ALTER TABLE public.profiles ADD COLUMN cover_url text;
ALTER TABLE public.profiles ADD COLUMN avatar_frame smallint;

CREATE OR REPLACE FUNCTION public.profile_xp(_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT (
    (SELECT count(*) FROM public.posts WHERE author_id = _id) * 10
    + (SELECT count(*) FROM public.comments WHERE author_id = _id) * 3
    + (SELECT count(*) FROM public.post_likes l JOIN public.posts p ON p.id = l.post_id
        WHERE p.author_id = _id AND l.user_id <> _id) * 2
    + (SELECT count(*) FROM public.follows WHERE following_id = _id) * 5
    + (SELECT count(*) FROM public.lfg_posts WHERE author_id = _id) * 5
  )::integer
$$;

CREATE OR REPLACE FUNCTION public.check_avatar_frame()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  need integer;
BEGIN
  IF NEW.avatar_frame IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.avatar_frame IS NOT DISTINCT FROM OLD.avatar_frame THEN
    RETURN NEW;
  END IF;
  need := (ARRAY[1,1,2,2,3,3,4,5,6,7,8,9,10,12,15])[NEW.avatar_frame];
  IF need IS NULL THEN
    RAISE EXCEPTION 'Geçersiz çerçeve';
  END IF;
  IF public.profile_xp(NEW.id) < 25 * need * (need - 1) THEN
    RAISE EXCEPTION 'Bu çerçeve için seviye % gerekli', need;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER profiles_check_avatar_frame
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.check_avatar_frame();