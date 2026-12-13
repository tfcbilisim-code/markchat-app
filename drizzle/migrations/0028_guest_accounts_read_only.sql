ALTER TABLE public.profiles ADD COLUMN is_guest boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.is_guest()
RETURNS boolean LANGUAGE sql STABLE SET search_path TO ''
AS $$ SELECT coalesce((auth.jwt()->>'is_anonymous')::boolean, false) $$;
GRANT EXECUTE ON FUNCTION public.is_guest() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.block_guest_writes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF public.is_guest() THEN
    RAISE EXCEPTION 'Misafir olarak yalnızca gezebilirsin. Bunu yapmak için hesap oluştur.' USING ERRCODE = '42501';
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.block_guest_writes() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname NOT IN ('profiles', 'notification_settings')
  LOOP
    EXECUTE format('CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes()', t);
  END LOOP;
END $$;

CREATE POLICY "Guests cannot upload" ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (NOT public.is_guest());

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, avatar_url, is_guest)
  VALUES (
    NEW.id,
    'oyuncu_' || substr(replace(NEW.id::text, '-', ''), 1, 10),
    CASE WHEN coalesce(NEW.is_anonymous, false) THEN 'Misafir'
      ELSE left(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(coalesce(NEW.email, ''), '@', 1), 'Oyuncu'), 40) END,
    coalesce(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    coalesce(NEW.is_anonymous, false)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.leaderboard(_limit integer DEFAULT 50)
 RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, avatar_frame integer, xp integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 SELECT p.id,p.username::text,p.display_name::text,p.avatar_url::text,p.avatar_frame::integer,public.profile_xp(p.id)::integer AS xp
 FROM public.profiles p
 WHERE NOT p.is_guest AND NOT EXISTS (SELECT 1 FROM public.bot_accounts b WHERE b.user_id = p.id)
 ORDER BY xp DESC,p.created_at LIMIT least(greatest(coalesce(_limit,50),1),100)
$function$;