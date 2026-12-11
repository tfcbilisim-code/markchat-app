CREATE TABLE public.nfts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 40),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  image_path text NOT NULL,
  price integer CHECK (price IS NULL OR price BETWEEN 1 AND 100000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX nfts_owner_idx ON public.nfts (owner_id, created_at DESC);
CREATE INDEX nfts_creator_idx ON public.nfts (creator_id);
CREATE INDEX nfts_listed_idx ON public.nfts (created_at DESC) WHERE price IS NOT NULL;
GRANT SELECT, DELETE ON public.nfts TO authenticated;
GRANT ALL ON public.nfts TO service_role;
ALTER TABLE public.nfts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read nfts" ON public.nfts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Owners delete own nfts" ON public.nfts FOR DELETE TO authenticated USING (owner_id = (SELECT auth.uid()));

CREATE TABLE public.nft_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nft_id uuid REFERENCES public.nfts(id) ON DELETE SET NULL,
  nft_name text NOT NULL,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  price integer NOT NULL CHECK (price BETWEEN 1 AND 100000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX nft_sales_seller_idx ON public.nft_sales (seller_id, created_at DESC);
CREATE INDEX nft_sales_buyer_idx ON public.nft_sales (buyer_id);
CREATE INDEX nft_sales_nft_idx ON public.nft_sales (nft_id);
GRANT SELECT ON public.nft_sales TO authenticated;
GRANT ALL ON public.nft_sales TO service_role;
ALTER TABLE public.nft_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read nft sales" ON public.nft_sales FOR SELECT TO authenticated
  USING (seller_id = (SELECT auth.uid()) OR buyer_id = (SELECT auth.uid()));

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
  -coalesce((SELECT sum(amount) FROM public.jeton_gifts WHERE sender_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.pet_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.decoration_purchases WHERE user_id=auth.uid()),0))::integer
$function$;

CREATE FUNCTION public.create_nft(_name text, _description text, _image_path text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); new_id uuid;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _name IS NULL OR char_length(btrim(_name)) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'NFT adı 2-40 karakter olmalı'; END IF;
 IF char_length(coalesce(_description, '')) > 300 THEN RAISE EXCEPTION 'Açıklama en fazla 300 karakter olabilir'; END IF;
 IF _image_path IS NULL OR _image_path NOT LIKE uid::text || '/%' THEN RAISE EXCEPTION 'Geçersiz görsel'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS (SELECT 1 FROM public.nfts WHERE image_path = _image_path) THEN RAISE EXCEPTION 'Bu görsel zaten bir NFT'; END IF;
 INSERT INTO public.nfts (creator_id, owner_id, name, description, image_path)
 VALUES (uid, uid, btrim(_name), btrim(coalesce(_description, '')), _image_path)
 RETURNING id INTO new_id;
 RETURN new_id;
END $function$;

CREATE FUNCTION public.set_nft_price(_nft uuid, _price integer)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _price IS NOT NULL AND _price NOT BETWEEN 1 AND 100000 THEN RAISE EXCEPTION 'Fiyat 1 ile 100.000 jeton arasında olmalı'; END IF;
 UPDATE public.nfts SET price = _price WHERE id = _nft AND owner_id = uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'Bu NFT sana ait değil'; END IF;
END $function$;

CREATE FUNCTION public.buy_nft(_nft uuid)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); balance integer; item public.nfts%ROWTYPE;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 SELECT * INTO item FROM public.nfts WHERE id = _nft FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'NFT bulunamadı'; END IF;
 IF item.owner_id = uid THEN RAISE EXCEPTION 'Bu NFT zaten senin'; END IF;
 IF item.price IS NULL THEN RAISE EXCEPTION 'Bu NFT satışta değil'; END IF;
 balance := public.jeton_balance();
 IF balance < item.price THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.nft_sales (nft_id, nft_name, seller_id, buyer_id, price) VALUES (item.id, item.name, item.owner_id, uid, item.price);
 UPDATE public.nfts SET owner_id = uid, price = NULL WHERE id = item.id;
 RETURN balance - item.price;
END $function$;

REVOKE EXECUTE ON FUNCTION public.create_nft(text, text, text), public.set_nft_price(uuid, integer), public.buy_nft(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_nft(text, text, text), public.set_nft_price(uuid, integer), public.buy_nft(uuid) TO authenticated, service_role;

ALTER TABLE public.notification_settings ADD COLUMN notifications_seen_at timestamptz;