CREATE TABLE public.nft_mints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  price integer NOT NULL CHECK (price >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX nft_mints_user_idx ON public.nft_mints (user_id);
GRANT SELECT ON public.nft_mints TO authenticated;
GRANT ALL ON public.nft_mints TO service_role;
ALTER TABLE public.nft_mints ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own nft mints" ON public.nft_mints FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.jeton_balance()
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
 SELECT (100+public.profile_xp(auth.uid())
  +coalesce((SELECT total_claimed FROM public.daily_jeton_claims WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(reward) FROM public.level_gift_claims WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(inviter_reward) FROM public.referrals WHERE inviter_id=auth.uid()),0)
  +coalesce((SELECT sum(invitee_reward) FROM public.referrals WHERE invitee_id=auth.uid()),0)
  +coalesce((SELECT sum(jetons) FROM public.coupon_redemptions WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(amount) FROM public.jeton_grants WHERE user_id=auth.uid()),0)
  +coalesce((SELECT sum(amount) FROM public.jeton_gifts WHERE recipient_id=auth.uid()),0)
  +coalesce((SELECT sum(price) FROM public.nft_sales WHERE seller_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.nft_sales WHERE buyer_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.nft_mints WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(amount) FROM public.jeton_gifts WHERE sender_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.pet_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.decoration_purchases WHERE user_id=auth.uid()),0))::integer
$function$;

CREATE OR REPLACE FUNCTION public.create_nft(_name text, _description text, _image_path text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); new_id uuid; fee constant integer := 1000;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _name IS NULL OR char_length(btrim(_name)) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'NFT adı 2-40 karakter olmalı'; END IF;
 IF char_length(coalesce(_description, '')) > 300 THEN RAISE EXCEPTION 'Açıklama en fazla 300 karakter olabilir'; END IF;
 IF _image_path IS NULL OR _image_path NOT LIKE uid::text || '/%' THEN RAISE EXCEPTION 'Geçersiz görsel'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS (SELECT 1 FROM public.nfts WHERE image_path = _image_path) THEN RAISE EXCEPTION 'Bu görsel zaten bir NFT'; END IF;
 IF public.jeton_balance() < fee THEN RAISE EXCEPTION 'NFT oluşturmak için 1000 jeton gerekli'; END IF;
 INSERT INTO public.nft_mints (user_id, price) VALUES (uid, fee);
 INSERT INTO public.nfts (creator_id, owner_id, name, description, image_path)
 VALUES (uid, uid, btrim(_name), btrim(coalesce(_description, '')), _image_path)
 RETURNING id INTO new_id;
 RETURN new_id;
END $function$;