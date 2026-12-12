CREATE TABLE public.game_rooms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 host_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 game text NOT NULL CHECK (game IN ('minecraft','roblox','among_us')),
 title text NOT NULL CHECK (length(title) BETWEEN 1 AND 80),
 target text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '6 hours'),
 UNIQUE (host_id, game),
 CHECK ((game = 'minecraft' AND length(target) <= 260 AND target ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?:[0-9]{1,5}$') OR (game = 'roblox' AND target ~ '^[0-9]{1,20}$') OR (game = 'among_us' AND target ~ '^([A-Z]{4}|[A-Z]{6})$'))
);
CREATE INDEX game_rooms_expiry_idx ON public.game_rooms(expires_at DESC);
GRANT SELECT,INSERT,DELETE ON public.game_rooms TO authenticated;
GRANT ALL ON public.game_rooms TO service_role;
ALTER TABLE public.game_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read unblocked active rooms or own" ON public.game_rooms FOR SELECT TO authenticated USING ((host_id = (select auth.uid())) OR (expires_at > now() AND NOT public.blocked_with(host_id)));
CREATE POLICY "Add own room" ON public.game_rooms FOR INSERT TO authenticated WITH CHECK (host_id = (select auth.uid()) AND expires_at > now() AND expires_at <= now() + interval '6 hours');
CREATE POLICY "Remove own room" ON public.game_rooms FOR DELETE TO authenticated USING (host_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.game_rooms AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));