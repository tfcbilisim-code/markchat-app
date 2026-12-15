ALTER TABLE public.profiles ADD COLUMN social_links jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_social_links_check
  CHECK (jsonb_typeof(social_links) = 'object' AND char_length(social_links::text) <= 1000);

DROP FUNCTION public.profile_communities(uuid);
CREATE FUNCTION public.profile_communities(_profile uuid)
RETURNS TABLE(id uuid, name text, kind text, game text, logo_path text, banner_path text, is_owner boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.name, c.kind, c.game, c.logo_path, c.banner_path, c.owner_id = _profile
  FROM public.communities c
  WHERE auth.uid() IS NOT NULL AND NOT public.is_banned() AND NOT public.blocked_with(_profile)
    AND (c.owner_id = _profile OR c.id IN (SELECT m.community_id FROM public.community_members m WHERE m.user_id = _profile))
  ORDER BY (c.owner_id = _profile) DESC, c.created_at, c.id
  LIMIT 50
$$;
REVOKE EXECUTE ON FUNCTION public.profile_communities(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profile_communities(uuid) TO authenticated, service_role;