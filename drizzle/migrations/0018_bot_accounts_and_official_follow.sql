CREATE TABLE public.bot_accounts (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.bot_accounts TO service_role;
ALTER TABLE public.bot_accounts ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.bot_accounts IS 'Audience bot accounts. No client policies on purpose: only database functions and the service role read it.';

CREATE OR REPLACE FUNCTION public.profile_xp(_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (
    (SELECT count(*) FROM public.posts WHERE author_id = _id) * 10
    + (SELECT count(*) FROM public.comments WHERE author_id = _id) * 3
    + (SELECT count(*) FROM public.post_likes l JOIN public.posts p ON p.id = l.post_id
        WHERE p.author_id = _id AND l.user_id <> _id) * 2
    + (SELECT count(*) FROM public.follows f WHERE f.following_id = _id
        AND NOT EXISTS (SELECT 1 FROM public.bot_accounts b WHERE b.user_id = f.follower_id)) * 5
    + (SELECT count(*) FROM public.lfg_posts WHERE author_id = _id) * 5
  )::integer
$function$;

CREATE OR REPLACE FUNCTION public.leaderboard(_limit integer DEFAULT 50)
 RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, avatar_frame integer, xp integer)
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 SELECT p.id,p.username::text,p.display_name::text,p.avatar_url::text,p.avatar_frame::integer,public.profile_xp(p.id)::integer AS xp
 FROM public.profiles p
 WHERE NOT EXISTS (SELECT 1 FROM public.bot_accounts b WHERE b.user_id = p.id)
 ORDER BY xp DESC,p.created_at LIMIT least(greatest(coalesce(_limit,50),1),100)
$function$;

CREATE OR REPLACE FUNCTION public.follow_official_account()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  official constant uuid := 'fc656b75-4615-4b67-b4b2-32a26b4eecff';
BEGIN
  IF NEW.id <> official AND EXISTS (SELECT 1 FROM public.profiles WHERE id = official) THEN
    INSERT INTO public.follows (follower_id, following_id) VALUES (NEW.id, official) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.follow_official_account() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER profiles_follow_official AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.follow_official_account();