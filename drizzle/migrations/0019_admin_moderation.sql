create table public.user_bans (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  banned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index user_bans_banned_by_idx on public.user_bans (banned_by);
grant select on public.user_bans to authenticated;
grant all on public.user_bans to service_role;
alter table public.user_bans enable row level security;
create policy "Admins and the banned account read bans" on public.user_bans
  for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create function public.is_banned() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_bans where user_id = auth.uid())
$$;
revoke execute on function public.is_banned() from public, anon;
grant execute on function public.is_banned() to authenticated, service_role;

-- A banned account can neither read nor write any app table.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename <> 'user_bans' loop
    execute format(
      'create policy "Banned accounts are blocked" on public.%I as restrictive for all to authenticated using (not (select public.is_banned())) with check (not (select public.is_banned()))',
      t.tablename);
  end loop;
end $$;

create function public.admin_set_verified(_user uuid, _verified boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Bu işlem için yetkin yok';
  end if;
  if not exists (select 1 from public.profiles where id = _user) then
    raise exception 'Hesap bulunamadı';
  end if;
  if _verified then
    if not exists (select 1 from public.user_roles where user_id = _user and role = 'verified') then
      insert into public.user_roles (user_id, role) values (_user, 'verified');
    end if;
  else
    delete from public.user_roles where user_id = _user and role = 'verified';
  end if;
end $$;
revoke execute on function public.admin_set_verified(uuid, boolean) from public, anon;
grant execute on function public.admin_set_verified(uuid, boolean) to authenticated, service_role;

create policy "Admins delete any post" on public.posts
  for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));