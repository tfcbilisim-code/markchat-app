-- Frames 29-31 (Christmas)
CREATE OR REPLACE FUNCTION public.frame_price(_frame integer)
 RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
 SELECT (ARRAY[50,50,100,100,150,150,200,250,300,350,400,500,600,800,1000,1000,1000,1000,1000,1000,300,300,300,0,0,0,0,0,300,300,300])[_frame]
$function$;

-- Decorations 24-26 (2027)
ALTER TABLE public.profiles DROP CONSTRAINT profiles_profile_decoration_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_profile_decoration_check CHECK (profile_decoration BETWEEN 1 AND 26);
CREATE OR REPLACE FUNCTION public.buy_decoration(_decoration integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _decoration IS NULL OR _decoration NOT BETWEEN 1 AND 26 THEN RAISE EXCEPTION 'Geçersiz dekorasyon'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS (SELECT 1 FROM public.decoration_purchases WHERE user_id = uid AND decoration = _decoration) THEN RAISE EXCEPTION 'Bu dekorasyon zaten sende'; END IF;
 balance := public.jeton_balance();
 IF balance < 80 THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.decoration_purchases(user_id, decoration, price) VALUES (uid, _decoration, 80);
 RETURN balance - 80;
END $function$;

-- Chat bubbles and badges
CREATE TABLE public.item_purchases (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('bubble','badge')),
  item smallint NOT NULL,
  price integer NOT NULL CHECK (price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, item)
);
GRANT SELECT ON public.item_purchases TO authenticated;
GRANT ALL ON public.item_purchases TO service_role;
ALTER TABLE public.item_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own item purchases" ON public.item_purchases FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.item_purchases AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.item_purchases FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

CREATE FUNCTION public.item_price(_kind text, _item integer) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
 SELECT CASE WHEN _kind = 'bubble' AND _item BETWEEN 1 AND 3 THEN 200
             WHEN _kind = 'badge' AND _item BETWEEN 1 AND 3 THEN 150 END
$$;

CREATE FUNCTION public.buy_item(_kind text, _item integer) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE uid uuid := auth.uid(); cost integer := public.item_price(_kind, _item); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF cost IS NULL THEN RAISE EXCEPTION 'Geçersiz ürün'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS (SELECT 1 FROM public.item_purchases WHERE user_id = uid AND kind = _kind AND item = _item) THEN RAISE EXCEPTION 'Bu ürün zaten sende'; END IF;
 balance := public.jeton_balance();
 IF balance < cost THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.item_purchases(user_id, kind, item, price) VALUES (uid, _kind, _item, cost);
 RETURN balance - cost;
END $$;
REVOKE EXECUTE ON FUNCTION public.buy_item(text, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.buy_item(text, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.jeton_balance()
 RETURNS integer LANGUAGE sql STABLE SET search_path TO 'public'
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
  -coalesce((SELECT sum(price) FROM public.decoration_purchases WHERE user_id=auth.uid()),0)
  -coalesce((SELECT sum(price) FROM public.item_purchases WHERE user_id=auth.uid()),0))::integer
$function$;

-- Profile: worn bubble/badge, devices, presence
ALTER TABLE public.profiles
  ADD COLUMN chat_bubble smallint,
  ADD COLUMN profile_badge smallint,
  ADD COLUMN devices text[] NOT NULL DEFAULT '{}' CHECK (devices <@ ARRAY['Mobil','PC','PlayStation','Xbox','Nintendo Switch']::text[]),
  ADD COLUMN last_seen_at timestamptz;

CREATE FUNCTION public.check_profile_items() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
 IF NEW.chat_bubble IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.chat_bubble IS DISTINCT FROM OLD.chat_bubble)
    AND NOT EXISTS (SELECT 1 FROM public.item_purchases WHERE user_id = NEW.id AND kind = 'bubble' AND item = NEW.chat_bubble) THEN
   RAISE EXCEPTION 'Bu sohbet balonunu önce satın almalısın';
 END IF;
 IF NEW.profile_badge IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.profile_badge IS DISTINCT FROM OLD.profile_badge)
    AND NOT EXISTS (SELECT 1 FROM public.item_purchases WHERE user_id = NEW.id AND kind = 'badge' AND item = NEW.profile_badge) THEN
   RAISE EXCEPTION 'Bu rozeti önce satın almalısın';
 END IF;
 -- The browser may only say "I am here now", never pick the time.
 IF TG_OP = 'INSERT' THEN
   NEW.last_seen_at := NULL;
 ELSIF NEW.last_seen_at IS DISTINCT FROM OLD.last_seen_at THEN
   NEW.last_seen_at := now();
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER profiles_check_items BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.check_profile_items();

-- Relationship labels on a profile
CREATE TABLE public.profile_relations (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  other_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('best_friend','friend','soulmate','sibling','moderator')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, other_id),
  CONSTRAINT profile_relations_not_self CHECK (user_id <> other_id)
);
CREATE INDEX profile_relations_other_idx ON public.profile_relations (other_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_relations TO authenticated;
GRANT ALL ON public.profile_relations TO service_role;
ALTER TABLE public.profile_relations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read relations" ON public.profile_relations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users add own relations" ON public.profile_relations FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users edit own relations" ON public.profile_relations FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users remove own relations" ON public.profile_relations FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "No relations across a block" ON public.profile_relations AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.blocked_with(other_id));
CREATE POLICY "Banned accounts are blocked" ON public.profile_relations AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.profile_relations FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

CREATE FUNCTION public.limit_profile_relations() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF (SELECT count(*) FROM public.profile_relations WHERE user_id = NEW.user_id) >= 20 THEN
   RAISE EXCEPTION 'En fazla 20 kişi ekleyebilirsin';
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.limit_profile_relations() FROM public, anon, authenticated;
CREATE TRIGGER profile_relations_limit BEFORE INSERT ON public.profile_relations FOR EACH ROW EXECUTE FUNCTION public.limit_profile_relations();

INSERT INTO public.profile_relations (user_id, other_id, kind)
SELECT id, best_friend_id, 'best_friend' FROM public.profiles WHERE best_friend_id IS NOT NULL;
COMMENT ON COLUMN public.profiles.best_friend_id IS 'DEPRECATED: replaced by profile_relations';

CREATE OR REPLACE FUNCTION public.apply_user_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.follows
   WHERE (follower_id = NEW.blocker_id AND following_id = NEW.blocked_id)
      OR (follower_id = NEW.blocked_id AND following_id = NEW.blocker_id);
  DELETE FROM public.profile_alerts
   WHERE (user_id = NEW.blocker_id AND target_id = NEW.blocked_id)
      OR (user_id = NEW.blocked_id AND target_id = NEW.blocker_id);
  DELETE FROM public.profile_relations
   WHERE (user_id = NEW.blocker_id AND other_id = NEW.blocked_id)
      OR (user_id = NEW.blocked_id AND other_id = NEW.blocker_id);
  UPDATE public.profiles SET best_friend_id = NULL
   WHERE (id = NEW.blocker_id AND best_friend_id = NEW.blocked_id)
      OR (id = NEW.blocked_id AND best_friend_id = NEW.blocker_id);
  RETURN NEW;
END $$;

-- Supporters: who sent a profile the most jetons
CREATE FUNCTION public.profile_supporters(_profile uuid, _limit integer DEFAULT 50)
RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, avatar_frame integer, total integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT p.id, p.username::text, p.display_name::text, p.avatar_url::text, p.avatar_frame::integer, g.total::integer
 FROM (SELECT sender_id, sum(amount) AS total FROM public.jeton_gifts WHERE recipient_id = _profile GROUP BY sender_id) g
 JOIN public.profiles p ON p.id = g.sender_id
 WHERE auth.uid() IS NOT NULL AND NOT public.is_banned()
 ORDER BY g.total DESC, p.created_at
 LIMIT least(greatest(coalesce(_limit, 50), 1), 100)
$$;
REVOKE EXECUTE ON FUNCTION public.profile_supporters(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.profile_supporters(uuid, integer) TO authenticated, service_role;

-- Posts can carry a Minecraft world or add-on file
ALTER TABLE public.posts
  ADD COLUMN file_path text,
  ADD COLUMN file_name text CHECK (file_name IS NULL OR char_length(file_name) BETWEEN 1 AND 120),
  ADD COLUMN file_size integer CHECK (file_size IS NULL OR file_size > 0);
ALTER TABLE public.posts ADD CONSTRAINT posts_file_path_check CHECK (
  file_path IS NULL OR (file_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(mcworld|mcpack|mcaddon|mctemplate|zip)$' AND file_path LIKE author_id::text || '/%' AND file_name IS NOT NULL AND file_size IS NOT NULL));
ALTER TABLE public.posts DROP CONSTRAINT posts_check;
ALTER TABLE public.posts ADD CONSTRAINT posts_check CHECK (content <> '' OR image_url IS NOT NULL OR video_url IS NOT NULL OR file_path IS NOT NULL);

-- Team search: free player count
ALTER TABLE public.lfg_posts DROP CONSTRAINT lfg_posts_slots_check;
ALTER TABLE public.lfg_posts ADD CONSTRAINT lfg_posts_slots_check CHECK (slots BETWEEN 1 AND 999);

-- Direct-message stickers cover the whole sticker sheet
ALTER TABLE public.messages DROP CONSTRAINT messages_sticker_id_check;
ALTER TABLE public.messages ADD CONSTRAINT messages_sticker_id_check CHECK (sticker_id BETWEEN 1 AND 28);

-- A direct-message background is seen by both sides
ALTER TABLE public.chat_preferences ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
DROP POLICY "Users read chat preferences" ON public.chat_preferences;
CREATE POLICY "Participants read chat preferences" ON public.chat_preferences FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR other_id = (select auth.uid()));

-- Community events ("Olaylar")
ALTER TABLE public.events ADD COLUMN community_id uuid REFERENCES public.communities(id) ON DELETE CASCADE;
CREATE INDEX events_community_idx ON public.events (community_id, starts_at);
CREATE POLICY "Community events need membership" ON public.events AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (community_id IS NULL OR community_id IN (SELECT community_id FROM public.community_members WHERE user_id = (select auth.uid())));