-- Market catalog: 3 new frames, pets and decorations
ALTER TABLE public.profiles DROP CONSTRAINT profiles_profile_pet_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_profile_pet_check CHECK (profile_pet BETWEEN 1 AND 28);
ALTER TABLE public.pet_purchases DROP CONSTRAINT pet_purchases_pet_check;
ALTER TABLE public.pet_purchases ADD CONSTRAINT pet_purchases_pet_check CHECK (pet BETWEEN 1 AND 28);
ALTER TABLE public.profiles DROP CONSTRAINT profiles_profile_decoration_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_profile_decoration_check CHECK (profile_decoration BETWEEN 1 AND 23);
ALTER TABLE public.decoration_purchases DROP CONSTRAINT decoration_purchases_decoration_check;
ALTER TABLE public.decoration_purchases ADD CONSTRAINT decoration_purchases_decoration_check CHECK (decoration BETWEEN 1 AND 23);

CREATE OR REPLACE FUNCTION public.frame_price(_frame integer)
 RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
 SELECT (ARRAY[50,50,100,100,150,150,200,250,300,350,400,500,600,800,1000,1000,1000,1000,1000,1000,300,300,300])[_frame]
$function$;

CREATE OR REPLACE FUNCTION public.buy_pet(_pet integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid:=auth.uid(); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _pet NOT BETWEEN 1 AND 28 OR _pet IS NULL THEN RAISE EXCEPTION 'Geçersiz pet'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS(SELECT 1 FROM public.pet_purchases WHERE user_id=uid AND pet=_pet) THEN RAISE EXCEPTION 'Bu pet zaten sende'; END IF;
 balance:=public.jeton_balance();
 IF balance<100 THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.pet_purchases(user_id,pet,price) VALUES(uid,_pet,100);
 RETURN balance-100;
END $function$;

CREATE OR REPLACE FUNCTION public.buy_decoration(_decoration integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _decoration IS NULL OR _decoration NOT BETWEEN 1 AND 23 THEN RAISE EXCEPTION 'Geçersiz dekorasyon'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS (SELECT 1 FROM public.decoration_purchases WHERE user_id = uid AND decoration = _decoration) THEN RAISE EXCEPTION 'Bu dekorasyon zaten sende'; END IF;
 balance := public.jeton_balance();
 IF balance < 80 THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.decoration_purchases(user_id, decoration, price) VALUES (uid, _decoration, 80);
 RETURN balance - 80;
END $function$;

-- Display preferences
ALTER TABLE public.notification_settings
  ADD COLUMN theme text NOT NULL DEFAULT 'main' CHECK (theme IN ('main','light','black')),
  ADD COLUMN ui_scale smallint NOT NULL DEFAULT 100 CHECK (ui_scale IN (90,100,110,125));

-- Game accounts
CREATE TABLE public.game_accounts (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game text NOT NULL CHECK (char_length(game) BETWEEN 1 AND 40),
  game_name text NOT NULL DEFAULT '' CHECK (char_length(game_name) <= 40),
  game_uid text NOT NULL DEFAULT '' CHECK (char_length(game_uid) <= 60),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_accounts TO authenticated;
GRANT ALL ON public.game_accounts TO service_role;
ALTER TABLE public.game_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users see game accounts" ON public.game_accounts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users add own game accounts" ON public.game_accounts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users edit own game accounts" ON public.game_accounts FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users remove own game accounts" ON public.game_accounts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- Community roles
CREATE TABLE public.community_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 30),
  color text NOT NULL DEFAULT 'orange' CHECK (color IN ('orange','blue','green','pink','yellow','purple')),
  manage_community boolean NOT NULL DEFAULT false,
  manage_channels boolean NOT NULL DEFAULT false,
  manage_stickers boolean NOT NULL DEFAULT false,
  manage_messages boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (community_id, name)
);
CREATE TABLE public.community_member_roles (
  role_id uuid NOT NULL REFERENCES public.community_roles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, user_id)
);
CREATE INDEX community_member_roles_user_idx ON public.community_member_roles (user_id, community_id);
CREATE INDEX community_member_roles_community_idx ON public.community_member_roles (community_id);
CREATE TABLE public.community_stickers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 30),
  image_path text NOT NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_stickers_community_idx ON public.community_stickers (community_id);
CREATE INDEX community_stickers_created_by_idx ON public.community_stickers (created_by);

ALTER TABLE public.community_channels
  ADD COLUMN locked boolean NOT NULL DEFAULT false,
  ADD COLUMN write_role_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN background text NOT NULL DEFAULT 'plain' CHECK (background IN ('plain','orange','forest','ocean')),
  ADD COLUMN background_path text;
ALTER TABLE public.community_messages
  ADD COLUMN sticker_id uuid REFERENCES public.community_stickers(id) ON DELETE SET NULL;
CREATE INDEX community_messages_sticker_idx ON public.community_messages (sticker_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_roles, public.community_member_roles, public.community_stickers TO authenticated;
GRANT ALL ON public.community_roles, public.community_member_roles, public.community_stickers TO service_role;
GRANT UPDATE ON public.community_channels TO authenticated;
ALTER TABLE public.community_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_member_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_stickers ENABLE ROW LEVEL SECURITY;

-- Helpers
CREATE FUNCTION public.user_community_ids() RETURNS SETOF uuid
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT community_id FROM public.community_members WHERE user_id = auth.uid() $$;
REVOKE EXECUTE ON FUNCTION public.user_community_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_community_ids() TO authenticated, service_role;

CREATE FUNCTION public.community_can(_community uuid, _perm text) RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT EXISTS (SELECT 1 FROM public.communities WHERE id = _community AND owner_id = auth.uid())
  OR EXISTS (
   SELECT 1 FROM public.community_member_roles mr JOIN public.community_roles r ON r.id = mr.role_id
   WHERE mr.community_id = _community AND mr.user_id = auth.uid()
    AND CASE _perm WHEN 'community' THEN r.manage_community WHEN 'channels' THEN r.manage_channels
                   WHEN 'stickers' THEN r.manage_stickers WHEN 'messages' THEN r.manage_messages ELSE false END)
$$;
REVOKE EXECUTE ON FUNCTION public.community_can(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.community_can(uuid, text) TO authenticated, service_role;

-- Members see fellow members
DROP POLICY "Users read own membership" ON public.community_members;
CREATE POLICY "Members see fellow members" ON public.community_members FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR community_id IN (select public.user_community_ids()));

-- Roles: members read, owner manages
CREATE POLICY "Members see roles" ON public.community_roles FOR SELECT TO authenticated
  USING (community_id IN (select public.user_community_ids()));
CREATE POLICY "Owners add roles" ON public.community_roles FOR INSERT TO authenticated
  WITH CHECK (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners edit roles" ON public.community_roles FOR UPDATE TO authenticated
  USING (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())))
  WITH CHECK (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners remove roles" ON public.community_roles FOR DELETE TO authenticated
  USING (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())));

CREATE POLICY "Members see role assignments" ON public.community_member_roles FOR SELECT TO authenticated
  USING (community_id IN (select public.user_community_ids()));
CREATE POLICY "Owners assign roles" ON public.community_member_roles FOR INSERT TO authenticated
  WITH CHECK (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners unassign roles" ON public.community_member_roles FOR DELETE TO authenticated
  USING (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())));

CREATE FUNCTION public.check_member_role() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.community_roles WHERE id = NEW.role_id AND community_id = NEW.community_id) THEN
  RAISE EXCEPTION 'Rol bu topluluğa ait değil';
 END IF;
 IF NOT EXISTS (SELECT 1 FROM public.community_members WHERE community_id = NEW.community_id AND user_id = NEW.user_id) THEN
  RAISE EXCEPTION 'Bu kişi topluluğun üyesi değil';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER community_member_role_check BEFORE INSERT ON public.community_member_roles
  FOR EACH ROW EXECUTE FUNCTION public.check_member_role();

CREATE FUNCTION public.drop_member_roles() RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 DELETE FROM public.community_member_roles WHERE community_id = OLD.community_id AND user_id = OLD.user_id;
 RETURN OLD;
END $$;
CREATE TRIGGER community_member_left AFTER DELETE ON public.community_members
  FOR EACH ROW EXECUTE FUNCTION public.drop_member_roles();

-- Stickers
CREATE POLICY "Members see stickers" ON public.community_stickers FOR SELECT TO authenticated
  USING (community_id IN (select public.user_community_ids()));
CREATE POLICY "Sticker managers add stickers" ON public.community_stickers FOR INSERT TO authenticated
  WITH CHECK (created_by = (select auth.uid()) AND public.community_can(community_id, 'stickers'));
CREATE POLICY "Sticker managers remove stickers" ON public.community_stickers FOR DELETE TO authenticated
  USING (public.community_can(community_id, 'stickers'));

-- Community editing by owner or a role with the permission
DROP POLICY "Owners edit communities" ON public.communities;
CREATE POLICY "Managers edit communities" ON public.communities FOR UPDATE TO authenticated
  USING (public.community_can(id, 'community')) WITH CHECK (public.community_can(id, 'community'));
CREATE FUNCTION public.keep_community_owner() RETURNS trigger
 LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
 IF NEW.owner_id <> OLD.owner_id OR NEW.kind <> OLD.kind THEN RAISE EXCEPTION 'Topluluğun sahibi ve türü değiştirilemez'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER community_keep_owner BEFORE UPDATE ON public.communities
  FOR EACH ROW EXECUTE FUNCTION public.keep_community_owner();

-- Channels managed by owner or channel managers
DROP POLICY "Owners add channels" ON public.community_channels;
DROP POLICY "Owners remove channels" ON public.community_channels;
CREATE POLICY "Channel managers add channels" ON public.community_channels FOR INSERT TO authenticated
  WITH CHECK (public.community_can(community_id, 'channels'));
CREATE POLICY "Channel managers edit channels" ON public.community_channels FOR UPDATE TO authenticated
  USING (public.community_can(community_id, 'channels')) WITH CHECK (public.community_can(community_id, 'channels'));
CREATE POLICY "Channel managers remove channels" ON public.community_channels FOR DELETE TO authenticated
  USING (public.community_can(community_id, 'channels'));
CREATE FUNCTION public.keep_channel_community() RETURNS trigger
 LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
 IF NEW.community_id <> OLD.community_id THEN RAISE EXCEPTION 'Kanal başka topluluğa taşınamaz'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER channel_keep_community BEFORE UPDATE ON public.community_channels
  FOR EACH ROW EXECUTE FUNCTION public.keep_channel_community();

-- Messages: moderators may delete; locked channels and stickers are checked on insert
DROP POLICY "Senders delete group messages" ON public.community_messages;
CREATE POLICY "Senders and moderators delete group messages" ON public.community_messages FOR DELETE TO authenticated
  USING (sender_id = (select auth.uid()) OR public.community_can(community_id, 'messages'));

CREATE OR REPLACE FUNCTION public.check_message_channel()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE is_locked boolean; allowed uuid[];
BEGIN
 IF NEW.channel_id IS NULL THEN
  SELECT id INTO NEW.channel_id FROM public.community_channels WHERE community_id = NEW.community_id ORDER BY created_at LIMIT 1;
 END IF;
 SELECT locked, write_role_ids INTO is_locked, allowed FROM public.community_channels WHERE id = NEW.channel_id AND community_id = NEW.community_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Kanal bu topluluğa ait değil'; END IF;
 IF is_locked AND NOT public.community_can(NEW.community_id, 'channels')
    AND NOT EXISTS (SELECT 1 FROM public.community_member_roles WHERE community_id = NEW.community_id AND user_id = NEW.sender_id AND role_id = ANY(allowed)) THEN
  RAISE EXCEPTION 'Bu kanal kilitli; yazma iznin yok';
 END IF;
 IF NEW.sticker_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.community_stickers WHERE id = NEW.sticker_id AND community_id = NEW.community_id) THEN
  RAISE EXCEPTION 'Sticker bu topluluğa ait değil';
 END IF;
 RETURN NEW;
END $function$;