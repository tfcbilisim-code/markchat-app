CREATE TABLE public.user_blocks (
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT user_blocks_not_self CHECK (blocker_id <> blocked_id)
);
CREATE INDEX user_blocks_blocked_id_idx ON public.user_blocks (blocked_id);
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own blocks" ON public.user_blocks FOR SELECT TO authenticated USING (blocker_id = (select auth.uid()));
CREATE POLICY "Users block as themselves" ON public.user_blocks FOR INSERT TO authenticated WITH CHECK (blocker_id = (select auth.uid()));
CREATE POLICY "Users unblock as themselves" ON public.user_blocks FOR DELETE TO authenticated USING (blocker_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.user_blocks AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));

CREATE TABLE public.profile_alerts (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_id),
  CONSTRAINT profile_alerts_not_self CHECK (user_id <> target_id)
);
CREATE INDEX profile_alerts_target_id_idx ON public.profile_alerts (target_id);
GRANT SELECT, INSERT, DELETE ON public.profile_alerts TO authenticated;
GRANT ALL ON public.profile_alerts TO service_role;
ALTER TABLE public.profile_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile alerts" ON public.profile_alerts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own profile alerts" ON public.profile_alerts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users remove own profile alerts" ON public.profile_alerts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.profile_alerts AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));

-- True when the caller and the other account have a block in either direction.
CREATE FUNCTION public.blocked_with(_other uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (
    select 1 from public.user_blocks
    where (blocker_id = auth.uid() and blocked_id = _other)
       or (blocker_id = _other and blocked_id = auth.uid())
  )
$$;
REVOKE EXECUTE ON FUNCTION public.blocked_with(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.blocked_with(uuid) TO authenticated, service_role;

CREATE POLICY "No follows across a block" ON public.follows AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.blocked_with(following_id));
CREATE POLICY "No messages across a block" ON public.messages AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.blocked_with(recipient_id));
CREATE POLICY "No calls across a block" ON public.audio_calls AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.blocked_with(recipient_id));
CREATE POLICY "Blocked authors are hidden" ON public.posts AS RESTRICTIVE FOR SELECT TO authenticated USING (author_id NOT IN (select blocked_id from public.user_blocks where blocker_id = (select auth.uid())));
CREATE POLICY "Blocked authors are hidden" ON public.comments AS RESTRICTIVE FOR SELECT TO authenticated USING (author_id NOT IN (select blocked_id from public.user_blocks where blocker_id = (select auth.uid())));

-- Blocking cuts the existing ties between the two accounts.
CREATE FUNCTION public.apply_user_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.follows
   WHERE (follower_id = NEW.blocker_id AND following_id = NEW.blocked_id)
      OR (follower_id = NEW.blocked_id AND following_id = NEW.blocker_id);
  DELETE FROM public.profile_alerts
   WHERE (user_id = NEW.blocker_id AND target_id = NEW.blocked_id)
      OR (user_id = NEW.blocked_id AND target_id = NEW.blocker_id);
  UPDATE public.profiles SET best_friend_id = NULL
   WHERE (id = NEW.blocker_id AND best_friend_id = NEW.blocked_id)
      OR (id = NEW.blocked_id AND best_friend_id = NEW.blocker_id);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.apply_user_block() FROM public, anon, authenticated;
CREATE TRIGGER user_blocks_apply AFTER INSERT ON public.user_blocks FOR EACH ROW EXECUTE FUNCTION public.apply_user_block();