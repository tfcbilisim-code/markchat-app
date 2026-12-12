CREATE TABLE public.live_streams (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 platform text NOT NULL CHECK (platform IN ('youtube','twitch')),
 target text NOT NULL,
 title text NOT NULL CHECK (length(title) BETWEEN 1 AND 80),
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '6 hours'),
 CHECK ((platform = 'youtube' AND target ~ '^[A-Za-z0-9_-]{11}$') OR (platform = 'twitch' AND target ~ '^[a-z0-9_]{1,25}$'))
);
CREATE INDEX live_streams_expiry_idx ON public.live_streams(expires_at DESC);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.live_streams TO authenticated;
GRANT ALL ON public.live_streams TO service_role;
ALTER TABLE public.live_streams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read unblocked active streams or own" ON public.live_streams FOR SELECT TO authenticated USING ((user_id = (select auth.uid())) OR (expires_at > now() AND NOT public.blocked_with(user_id)));
CREATE POLICY "Add own stream" ON public.live_streams FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND expires_at > now() AND expires_at <= now() + interval '6 hours');
CREATE POLICY "Update own stream" ON public.live_streams FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()) AND expires_at > now() AND expires_at <= now() + interval '6 hours');
CREATE POLICY "Remove own stream" ON public.live_streams FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.live_streams AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));