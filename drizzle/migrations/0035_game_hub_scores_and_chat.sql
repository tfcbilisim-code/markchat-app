CREATE TABLE public.game_room_scores (
  game text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  points bigint NOT NULL DEFAULT 0 CHECK (points >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game, user_id)
);
CREATE INDEX game_room_scores_rank_idx ON public.game_room_scores(game, points DESC);
CREATE INDEX game_room_scores_user_idx ON public.game_room_scores(user_id);
GRANT SELECT ON public.game_room_scores TO authenticated;
GRANT ALL ON public.game_room_scores TO service_role;
ALTER TABLE public.game_room_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read game scores" ON public.game_room_scores FOR SELECT TO authenticated USING (true);
CREATE POLICY "Banned accounts are blocked" ON public.game_room_scores AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));

-- Popularity a room gains is credited to its host for that game and stays after the room closes.
CREATE FUNCTION public.credit_room_popularity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.popularity > OLD.popularity THEN
    INSERT INTO public.game_room_scores(game, user_id, points) VALUES (NEW.game, NEW.host_id, NEW.popularity - OLD.popularity)
    ON CONFLICT (game, user_id) DO UPDATE SET points = public.game_room_scores.points + EXCLUDED.points, updated_at = now();
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.credit_room_popularity() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER credit_room_popularity AFTER UPDATE OF popularity ON public.game_rooms FOR EACH ROW EXECUTE FUNCTION public.credit_room_popularity();

INSERT INTO public.game_room_scores(game, user_id, points)
SELECT game, host_id, sum(popularity) FROM public.game_rooms WHERE popularity > 0 GROUP BY game, host_id;

CREATE FUNCTION public.game_leaderboard(_game text, _limit integer)
RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, avatar_frame integer, points bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_url, p.avatar_frame::integer, sum(s.points)::bigint AS points
  FROM public.game_room_scores s JOIN public.profiles p ON p.id = s.user_id
  WHERE auth.uid() IS NOT NULL AND NOT public.is_banned()
    AND (_game IS NULL OR _game = '' OR s.game = _game)
    AND NOT EXISTS (SELECT 1 FROM public.bot_accounts b WHERE b.user_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.user_bans ub WHERE ub.user_id = p.id)
  GROUP BY p.id
  HAVING sum(s.points) > 0
  ORDER BY points DESC, p.username
  LIMIT LEAST(GREATEST(coalesce(_limit, 50), 1), 100)
$$;
REVOKE EXECUTE ON FUNCTION public.game_leaderboard(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_leaderboard(text, integer) TO authenticated, service_role;

CREATE TABLE public.game_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game text NOT NULL CHECK (game IN ('all','minecraft','roblox','among_us','brawl_stars','cs2','valorant','lol','pubg_mobile','mobile_legends','clash_royale','clash_of_clans','gacha_life','irl')),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (btrim(content) <> '' AND char_length(content) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX game_chat_messages_game_idx ON public.game_chat_messages(game, created_at DESC);
CREATE INDEX game_chat_messages_sender_idx ON public.game_chat_messages(sender_id);
GRANT SELECT, INSERT, DELETE ON public.game_chat_messages TO authenticated;
GRANT ALL ON public.game_chat_messages TO service_role;
ALTER TABLE public.game_chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read game chat of unblocked players" ON public.game_chat_messages FOR SELECT TO authenticated USING (sender_id = (select auth.uid()) OR NOT public.blocked_with(sender_id));
CREATE POLICY "Write own game chat message" ON public.game_chat_messages FOR INSERT TO authenticated WITH CHECK (sender_id = (select auth.uid()));
CREATE POLICY "Senders and admins delete game chat" ON public.game_chat_messages FOR DELETE TO authenticated USING (sender_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Banned accounts are blocked" ON public.game_chat_messages AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.game_chat_messages FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();