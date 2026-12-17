ALTER TABLE public.posts ADD COLUMN community_id uuid REFERENCES public.communities(id) ON DELETE CASCADE;
CREATE INDEX posts_community_id_idx ON public.posts (community_id, created_at DESC) WHERE community_id IS NOT NULL;

CREATE POLICY "Community posts are for members" ON public.posts AS RESTRICTIVE FOR SELECT TO authenticated
  USING (community_id IS NULL OR community_id IN (SELECT public.user_community_ids()));
CREATE POLICY "Only members post in a community" ON public.posts AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (community_id IS NULL OR community_id IN (SELECT public.user_community_ids()));
CREATE POLICY "Community managers delete community posts" ON public.posts FOR DELETE TO authenticated
  USING (community_id IS NOT NULL AND public.community_can(community_id, 'messages'));

CREATE FUNCTION public.community_stats(_community uuid) RETURNS TABLE(members integer, posts integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (SELECT count(*)::integer FROM public.community_members m WHERE m.community_id = _community),
         (SELECT count(*)::integer FROM public.posts p WHERE p.community_id = _community);
$$;
REVOKE ALL ON FUNCTION public.community_stats(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.community_stats(uuid) TO authenticated;