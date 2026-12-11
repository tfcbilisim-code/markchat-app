CREATE TABLE public.events(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK(kind IN ('tournament','event')),
 owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(char_length(title) BETWEEN 3 AND 80),
 description text NOT NULL DEFAULT '' CHECK(char_length(description)<=600),
 game text CHECK(game IS NULL OR char_length(game)<=60),
 starts_at timestamptz NOT NULL,
 max_players integer CHECK(max_players IS NULL OR max_players BETWEEN 2 AND 1000),
 created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX events_kind_starts_idx ON public.events(kind,starts_at);
CREATE INDEX events_owner_idx ON public.events(owner_id);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.events TO authenticated;GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read events" ON public.events FOR SELECT TO authenticated USING(true);
CREATE POLICY "Members create own events" ON public.events FOR INSERT TO authenticated WITH CHECK(owner_id=(select auth.uid()));
CREATE POLICY "Owners update events" ON public.events FOR UPDATE TO authenticated USING(owner_id=(select auth.uid())) WITH CHECK(owner_id=(select auth.uid()));
CREATE POLICY "Owners delete events" ON public.events FOR DELETE TO authenticated USING(owner_id=(select auth.uid()));

CREATE TABLE public.event_participants(
 event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(event_id,user_id));
CREATE INDEX event_participants_user_idx ON public.event_participants(user_id);
GRANT SELECT,INSERT,DELETE ON public.event_participants TO authenticated;GRANT ALL ON public.event_participants TO service_role;
ALTER TABLE public.event_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read participants" ON public.event_participants FOR SELECT TO authenticated USING(true);
CREATE POLICY "Members join as themselves" ON public.event_participants FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY "Members leave themselves" ON public.event_participants FOR DELETE TO authenticated USING(user_id=(select auth.uid()));
CREATE OR REPLACE FUNCTION public.check_event_capacity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m integer;
BEGIN
 SELECT max_players INTO m FROM public.events WHERE id=NEW.event_id FOR UPDATE;
 IF m IS NOT NULL AND (SELECT count(*) FROM public.event_participants WHERE event_id=NEW.event_id)>=m THEN RAISE EXCEPTION 'Kontenjan dolu'; END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.check_event_capacity() FROM public,anon,authenticated;
CREATE TRIGGER event_capacity BEFORE INSERT ON public.event_participants FOR EACH ROW EXECUTE FUNCTION public.check_event_capacity();

CREATE OR REPLACE FUNCTION public.leaderboard(_limit integer DEFAULT 50) RETURNS TABLE(id uuid,username text,display_name text,avatar_url text,avatar_frame integer,xp integer) LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT p.id,p.username::text,p.display_name::text,p.avatar_url::text,p.avatar_frame::integer,public.profile_xp(p.id)::integer AS xp FROM public.profiles p ORDER BY xp DESC,p.created_at LIMIT least(greatest(coalesce(_limit,50),1),100)
$$;
REVOKE EXECUTE ON FUNCTION public.leaderboard(integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.leaderboard(integer) TO authenticated,service_role;

CREATE TABLE public.referrals(
 invitee_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 inviter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 inviter_reward integer NOT NULL DEFAULT 50 CHECK(inviter_reward>=0),
 invitee_reward integer NOT NULL DEFAULT 50 CHECK(invitee_reward>=0),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(invitee_id<>inviter_id));
CREATE INDEX referrals_inviter_idx ON public.referrals(inviter_id);
GRANT SELECT ON public.referrals TO authenticated;GRANT ALL ON public.referrals TO service_role;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own referrals" ON public.referrals FOR SELECT TO authenticated USING(inviter_id=(select auth.uid()) OR invitee_id=(select auth.uid()));

CREATE TABLE public.coupons(
 code text PRIMARY KEY CHECK(code=upper(code) AND char_length(code) BETWEEN 3 AND 40),
 jetons integer NOT NULL CHECK(jetons>0),
 max_uses integer CHECK(max_uses IS NULL OR max_uses>0),
 expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.coupons TO service_role;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.coupon_redemptions(
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 code text NOT NULL REFERENCES public.coupons(code) ON DELETE RESTRICT,
 jetons integer NOT NULL CHECK(jetons>0),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,code));
CREATE INDEX coupon_redemptions_code_idx ON public.coupon_redemptions(code);
GRANT SELECT ON public.coupon_redemptions TO authenticated;GRANT ALL ON public.coupon_redemptions TO service_role;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own redemptions" ON public.coupon_redemptions FOR SELECT TO authenticated USING(user_id=(select auth.uid()));

CREATE OR REPLACE FUNCTION public.jeton_balance() RETURNS integer LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT (100+public.profile_xp(auth.uid())
  +coalesce((SELECT total_claimed FROM public.daily_jeton_claims WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(reward) FROM public.level_gift_claims WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(inviter_reward) FROM public.referrals WHERE inviter_id=auth.uid()),0)
  +coalesce((SELECT sum(invitee_reward) FROM public.referrals WHERE invitee_id=auth.uid()),0)
  +coalesce((SELECT sum(jetons) FROM public.coupon_redemptions WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.pet_purchases WHERE user_id=auth.uid()),0))::integer
$$;

CREATE OR REPLACE FUNCTION public.claim_referral(_username text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); created timestamptz; inviter uuid;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 SELECT created_at INTO created FROM public.profiles WHERE id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF created < now()-interval '7 days' THEN RAISE EXCEPTION 'Davet kodu yalnızca yeni hesaplarda kullanılabilir'; END IF;
 IF EXISTS(SELECT 1 FROM public.referrals WHERE invitee_id=uid) THEN RAISE EXCEPTION 'Zaten bir davet kodu kullandın'; END IF;
 SELECT id INTO inviter FROM public.profiles WHERE username=lower(trim(leading '@' from trim(coalesce(_username,''))));
 IF inviter IS NULL THEN RAISE EXCEPTION 'Bu davet kodu bulunamadı'; END IF;
 IF inviter=uid THEN RAISE EXCEPTION 'Kendi davet kodunu kullanamazsın'; END IF;
 IF EXISTS(SELECT 1 FROM public.referrals WHERE invitee_id=inviter AND inviter_id=uid) THEN RAISE EXCEPTION 'Seni davet eden kişinin kodunu kullanamazsın'; END IF;
 INSERT INTO public.referrals(invitee_id,inviter_id) VALUES(uid,inviter);
 RETURN public.jeton_balance();
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_referral(text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.claim_referral(text) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.redeem_coupon(_code text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); c public.coupons%ROWTYPE;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 SELECT * INTO c FROM public.coupons WHERE code=upper(trim(coalesce(_code,''))) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Kupon kodu geçersiz'; END IF;
 IF c.expires_at IS NOT NULL AND c.expires_at<now() THEN RAISE EXCEPTION 'Bu kuponun süresi dolmuş'; END IF;
 IF EXISTS(SELECT 1 FROM public.coupon_redemptions WHERE user_id=uid AND code=c.code) THEN RAISE EXCEPTION 'Bu kuponu zaten kullandın'; END IF;
 IF c.max_uses IS NOT NULL AND (SELECT count(*) FROM public.coupon_redemptions WHERE code=c.code)>=c.max_uses THEN RAISE EXCEPTION 'Bu kuponun kullanım hakkı bitti'; END IF;
 INSERT INTO public.coupon_redemptions(user_id,code,jetons) VALUES(uid,c.code,c.jetons);
 RETURN public.jeton_balance();
END $$;
REVOKE EXECUTE ON FUNCTION public.redeem_coupon(text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.redeem_coupon(text) TO authenticated,service_role;