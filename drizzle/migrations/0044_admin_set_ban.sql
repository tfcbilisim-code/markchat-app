CREATE OR REPLACE FUNCTION public.admin_set_ban(_user uuid, _banned boolean, _hours integer DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Bu işlem için yetkin yok';
  end if;
  if _user = auth.uid() then
    raise exception 'Bu işlemi kendi hesabına uygulayamazsın';
  end if;
  if public.has_role(_user, 'admin') then
    raise exception 'Yönetici hesaplarına işlem yapılamaz';
  end if;
  if not exists (select 1 from public.profiles where id = _user) then
    raise exception 'Hesap bulunamadı';
  end if;
  if not _banned then
    delete from public.user_bans where user_id = _user;
    return;
  end if;
  if _hours is not null and _hours not in (24, 72, 168, 720) then
    raise exception 'Geçersiz ban süresi';
  end if;
  insert into public.user_bans (user_id, banned_by, until)
  values (_user, auth.uid(), case when _hours is null then null else now() + make_interval(hours => _hours) end)
  on conflict (user_id) do update set banned_by = excluded.banned_by, until = excluded.until, created_at = now();
end $function$;
REVOKE EXECUTE ON FUNCTION public.admin_set_ban(uuid, boolean, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_ban(uuid, boolean, integer) TO authenticated, service_role;