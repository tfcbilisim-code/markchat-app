CREATE TYPE public.app_role AS ENUM ('admin','verified');
CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 role public.app_role NOT NULL,
 UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users see badges" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
INSERT INTO public.user_roles(user_id, role) SELECT id, r.role FROM public.profiles, (VALUES ('admin'::public.app_role), ('verified'::public.app_role)) AS r(role) WHERE username = 'markchat';

CREATE TABLE public.jeton_grants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 amount integer NOT NULL CHECK (amount > 0),
 note text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jeton_grants_user_idx ON public.jeton_grants(user_id);
GRANT SELECT ON public.jeton_grants TO authenticated; GRANT ALL ON public.jeton_grants TO service_role;
ALTER TABLE public.jeton_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own jeton grants" ON public.jeton_grants FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
INSERT INTO public.jeton_grants(user_id, amount, note) SELECT id, 10000, 'MarkChat resmi hesabı' FROM public.profiles WHERE username = 'markchat';

CREATE TABLE public.jeton_gifts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE CHECK (recipient_id <> sender_id),
 amount integer NOT NULL CHECK (amount > 0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jeton_gifts_sender_idx ON public.jeton_gifts(sender_id, created_at DESC);
CREATE INDEX jeton_gifts_recipient_idx ON public.jeton_gifts(recipient_id, created_at DESC);
GRANT SELECT ON public.jeton_gifts TO authenticated; GRANT ALL ON public.jeton_gifts TO service_role;
ALTER TABLE public.jeton_gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read jeton gifts" ON public.jeton_gifts FOR SELECT TO authenticated USING (sender_id = (select auth.uid()) OR recipient_id = (select auth.uid()));

CREATE TABLE public.decoration_purchases (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 decoration smallint NOT NULL CHECK (decoration BETWEEN 1 AND 20),
 price integer NOT NULL CHECK (price >= 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, decoration)
);
GRANT SELECT ON public.decoration_purchases TO authenticated; GRANT ALL ON public.decoration_purchases TO service_role;
ALTER TABLE public.decoration_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read decoration purchases" ON public.decoration_purchases FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

ALTER TABLE public.profiles ADD COLUMN profile_decoration smallint CHECK (profile_decoration BETWEEN 1 AND 20);
ALTER TABLE public.profiles ADD COLUMN best_friend_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL CHECK (best_friend_id <> id);
CREATE INDEX profiles_best_friend_idx ON public.profiles(best_friend_id);

CREATE OR REPLACE FUNCTION public.jeton_balance() RETURNS integer LANGUAGE sql STABLE SET search_path = public AS $$
 SELECT (100+public.profile_xp(auth.uid())
  +coalesce((SELECT total_claimed FROM public.daily_jeton_claims WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(reward) FROM public.level_gift_claims WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(inviter_reward) FROM public.referrals WHERE inviter_id=auth.uid()),0)
  +coalesce((SELECT sum(invitee_reward) FROM public.referrals WHERE invitee_id=auth.uid()),0)
  +coalesce((SELECT sum(jetons) FROM public.coupon_redemptions WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(amount) FROM public.jeton_grants WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(amount) FROM public.jeton_gifts WHERE recipient_id=auth.uid()),0)
  -coalesce((SELECT sum(amount) FROM public.jeton_gifts WHERE sender_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.pet_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.decoration_purchases WHERE user_id=auth.uid()),0))::integer
$$;

CREATE OR REPLACE FUNCTION public.gift_jetons(_recipient uuid, _amount integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'En az 1 jeton gönderebilirsin'; END IF;
 IF _amount > 100000 THEN RAISE EXCEPTION 'Tek seferde en fazla 100.000 jeton gönderebilirsin'; END IF;
 IF _recipient IS NULL OR _recipient = uid THEN RAISE EXCEPTION 'Kendine jeton gönderemezsin'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _recipient) THEN RAISE EXCEPTION 'Oyuncu bulunamadı'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.follows WHERE follower_id = uid AND following_id = _recipient)
    OR NOT EXISTS (SELECT 1 FROM public.follows WHERE follower_id = _recipient AND following_id = uid) THEN
  RAISE EXCEPTION 'Jeton hediye etmek için karşılıklı takipleşmelisiniz';
 END IF;
 balance := public.jeton_balance();
 IF balance < _amount THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.jeton_gifts(sender_id, recipient_id, amount) VALUES (uid, _recipient, _amount);
 RETURN balance - _amount;
END $$;
REVOKE EXECUTE ON FUNCTION public.gift_jetons(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.gift_jetons(uuid, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.buy_decoration(_decoration integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _decoration IS NULL OR _decoration NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Geçersiz dekorasyon'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS (SELECT 1 FROM public.decoration_purchases WHERE user_id = uid AND decoration = _decoration) THEN RAISE EXCEPTION 'Bu dekorasyon zaten sende'; END IF;
 balance := public.jeton_balance();
 IF balance < 100 THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.decoration_purchases(user_id, decoration, price) VALUES (uid, _decoration, 100);
 RETURN balance - 100;
END $$;
REVOKE EXECUTE ON FUNCTION public.buy_decoration(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.buy_decoration(integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.check_profile_decoration() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF NEW.profile_decoration IS NULL THEN RETURN NEW; END IF;
 IF TG_OP = 'UPDATE' AND NEW.profile_decoration IS NOT DISTINCT FROM OLD.profile_decoration THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.decoration_purchases WHERE user_id = NEW.id AND decoration = NEW.profile_decoration) THEN RAISE EXCEPTION 'Bu dekorasyonu önce satın almalısın'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER profiles_check_decoration BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.check_profile_decoration();

ALTER TABLE public.communities ADD COLUMN logo_path text;
ALTER TABLE public.communities ADD COLUMN banner_path text;
CREATE TABLE public.community_channels (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX community_channels_name_idx ON public.community_channels(community_id, lower(name));
GRANT SELECT, INSERT, DELETE ON public.community_channels TO authenticated; GRANT ALL ON public.community_channels TO service_role;
ALTER TABLE public.community_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members see channels" ON public.community_channels FOR SELECT TO authenticated USING (community_id IN (SELECT community_id FROM public.community_members WHERE user_id = (select auth.uid())));
CREATE POLICY "Owners add channels" ON public.community_channels FOR INSERT TO authenticated WITH CHECK (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())));
CREATE POLICY "Owners remove channels" ON public.community_channels FOR DELETE TO authenticated USING (community_id IN (SELECT id FROM public.communities WHERE owner_id = (select auth.uid())));
ALTER TABLE public.community_messages ADD COLUMN channel_id uuid REFERENCES public.community_channels(id) ON DELETE CASCADE;
CREATE INDEX community_messages_channel_idx ON public.community_messages(channel_id, created_at DESC);
INSERT INTO public.community_channels(community_id, name) SELECT id, 'genel' FROM public.communities;
UPDATE public.community_messages m SET channel_id = c.id FROM public.community_channels c WHERE c.community_id = m.community_id;

CREATE OR REPLACE FUNCTION public.create_default_channel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 INSERT INTO public.community_channels(community_id, name) VALUES (NEW.id, 'genel');
 RETURN NEW;
END $$;
CREATE TRIGGER community_default_channel AFTER INSERT ON public.communities FOR EACH ROW EXECUTE FUNCTION public.create_default_channel();

CREATE OR REPLACE FUNCTION public.check_message_channel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.channel_id IS NULL THEN
  SELECT id INTO NEW.channel_id FROM public.community_channels WHERE community_id = NEW.community_id ORDER BY created_at LIMIT 1;
 ELSIF NOT EXISTS (SELECT 1 FROM public.community_channels WHERE id = NEW.channel_id AND community_id = NEW.community_id) THEN
  RAISE EXCEPTION 'Kanal bu topluluğa ait değil';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER community_message_channel BEFORE INSERT ON public.community_messages FOR EACH ROW EXECUTE FUNCTION public.check_message_channel();