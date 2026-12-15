CREATE TABLE public.profile_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (path LIKE user_id::text || '/%' AND length(path) <= 200)
);
CREATE INDEX profile_photos_user_idx ON public.profile_photos(user_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.profile_photos TO authenticated;
GRANT ALL ON public.profile_photos TO service_role;
ALTER TABLE public.profile_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read album photos of unblocked players" ON public.profile_photos FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR NOT public.blocked_with(user_id));
CREATE POLICY "Add own album photo" ON public.profile_photos FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Remove own album photo" ON public.profile_photos FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.profile_photos AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.profile_photos FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

CREATE FUNCTION public.limit_profile_photos() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = NEW.user_id FOR UPDATE;
  IF (SELECT count(*) FROM public.profile_photos WHERE user_id = NEW.user_id) >= 4 THEN
    RAISE EXCEPTION 'Albüme en fazla 4 fotoğraf ekleyebilirsin';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.limit_profile_photos() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER limit_profile_photos BEFORE INSERT ON public.profile_photos FOR EACH ROW EXECUTE FUNCTION public.limit_profile_photos();

CREATE FUNCTION public.profile_communities(_profile uuid)
RETURNS TABLE(id uuid, name text, kind text, game text, logo_path text, is_owner boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.name, c.kind, c.game, c.logo_path, c.owner_id = _profile
  FROM public.communities c
  WHERE auth.uid() IS NOT NULL AND NOT public.is_banned() AND NOT public.blocked_with(_profile)
    AND (c.owner_id = _profile OR c.id IN (SELECT m.community_id FROM public.community_members m WHERE m.user_id = _profile))
  ORDER BY (c.owner_id = _profile) DESC, c.created_at, c.id
  LIMIT 50
$$;
REVOKE EXECUTE ON FUNCTION public.profile_communities(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profile_communities(uuid) TO authenticated, service_role;