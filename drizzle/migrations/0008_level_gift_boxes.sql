CREATE TABLE public.level_gift_claims(user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, level integer NOT NULL CHECK(level>=2), reward integer NOT NULL DEFAULT 25 CHECK(reward>=0), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,level));
GRANT SELECT ON public.level_gift_claims TO authenticated;GRANT ALL ON public.level_gift_claims TO service_role;
ALTER TABLE public.level_gift_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read level gifts" ON public.level_gift_claims FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE OR REPLACE FUNCTION public.jeton_balance() RETURNS integer LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT (100+public.profile_xp(auth.uid())+coalesce((SELECT total_claimed FROM public.daily_jeton_claims WHERE user_id=auth.uid()),0)+coalesce((SELECT sum(reward) FROM public.level_gift_claims WHERE user_id=auth.uid()),0)-coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id=auth.uid()),0)-coalesce((SELECT sum(price) FROM public.pet_purchases WHERE user_id=auth.uid()),0))::integer
$$;
CREATE OR REPLACE FUNCTION public.open_level_gift(_level integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _level IS NULL OR _level<2 OR _level>100000 THEN RAISE EXCEPTION 'Geçersiz seviye'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF public.profile_xp(uid)::bigint < 25::bigint*_level*(_level-1) THEN RAISE EXCEPTION 'Bu seviyeye henüz ulaşmadın'; END IF;
 IF EXISTS(SELECT 1 FROM public.level_gift_claims WHERE user_id=uid AND level=_level) THEN RAISE EXCEPTION 'Bu kutuyu zaten açtın'; END IF;
 INSERT INTO public.level_gift_claims(user_id,level,reward) VALUES(uid,_level,25);
 RETURN public.jeton_balance();
END $$;
REVOKE EXECUTE ON FUNCTION public.open_level_gift(integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.open_level_gift(integer) TO authenticated,service_role;