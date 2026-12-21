ALTER TABLE public.user_bans ADD COLUMN until timestamptz;
COMMENT ON COLUMN public.user_bans.until IS 'When a temporary ban ends; NULL means the ban is permanent.';

CREATE OR REPLACE FUNCTION public.is_banned() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  select exists (select 1 from public.user_bans where user_id = auth.uid() and (until is null or until > now()))
$function$;

CREATE OR REPLACE FUNCTION public.banned_accounts() RETURNS TABLE(user_id uuid, kind text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  select b.user_id, case when b.until is null then 'locked' else 'temp' end
  from public.user_bans b
  where auth.uid() is not null and (b.until is null or b.until > now())
$function$;
REVOKE EXECUTE ON FUNCTION public.banned_accounts() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.banned_accounts() TO authenticated, service_role;