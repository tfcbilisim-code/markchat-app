CREATE TABLE public.message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('👍','🧡','😂','😮','😢','🔥')),
  dm_id uuid REFERENCES public.messages(id) ON DELETE CASCADE,
  community_message_id uuid REFERENCES public.community_messages(id) ON DELETE CASCADE,
  room_message_id uuid REFERENCES public.game_room_messages(id) ON DELETE CASCADE,
  game_message_id uuid REFERENCES public.game_chat_messages(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT message_reactions_one_target CHECK (num_nonnulls(dm_id, community_message_id, room_message_id, game_message_id) = 1)
);
CREATE UNIQUE INDEX message_reactions_once_idx ON public.message_reactions (user_id, emoji, dm_id, community_message_id, room_message_id, game_message_id) NULLS NOT DISTINCT;
CREATE INDEX message_reactions_dm_idx ON public.message_reactions(dm_id) WHERE dm_id IS NOT NULL;
CREATE INDEX message_reactions_community_idx ON public.message_reactions(community_message_id) WHERE community_message_id IS NOT NULL;
CREATE INDEX message_reactions_room_idx ON public.message_reactions(room_message_id) WHERE room_message_id IS NOT NULL;
CREATE INDEX message_reactions_game_idx ON public.message_reactions(game_message_id) WHERE game_message_id IS NOT NULL;

GRANT SELECT, INSERT, DELETE ON public.message_reactions TO authenticated;
GRANT ALL ON public.message_reactions TO service_role;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

-- The sub-selects run with the caller's own access, so a reaction is visible only with its message.
CREATE POLICY "Read reactions of visible messages" ON public.message_reactions FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.messages m WHERE m.id = dm_id)
  OR EXISTS (SELECT 1 FROM public.community_messages m WHERE m.id = community_message_id)
  OR EXISTS (SELECT 1 FROM public.game_room_messages m WHERE m.id = room_message_id)
  OR EXISTS (SELECT 1 FROM public.game_chat_messages m WHERE m.id = game_message_id)
);
CREATE POLICY "React to visible messages as yourself" ON public.message_reactions FOR INSERT TO authenticated WITH CHECK (
  user_id = (select auth.uid()) AND (
    EXISTS (SELECT 1 FROM public.messages m WHERE m.id = dm_id)
    OR EXISTS (SELECT 1 FROM public.community_messages m WHERE m.id = community_message_id)
    OR EXISTS (SELECT 1 FROM public.game_room_messages m WHERE m.id = room_message_id)
    OR EXISTS (SELECT 1 FROM public.game_chat_messages m WHERE m.id = game_message_id)
  )
);
CREATE POLICY "Remove own reactions" ON public.message_reactions FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.message_reactions AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.message_reactions FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();