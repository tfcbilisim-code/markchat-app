CREATE TABLE public.pet_purchases (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, pet smallint NOT NULL CHECK(pet BETWEEN 1 AND 25), price integer NOT NULL CHECK(price>=0), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,pet)
);
GRANT SELECT ON public.pet_purchases TO authenticated; GRANT ALL ON public.pet_purchases TO service_role;
ALTER TABLE public.pet_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read pet purchases" ON public.pet_purchases FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
INSERT INTO public.pet_purchases(user_id,pet,price) SELECT id,profile_pet,0 FROM public.profiles WHERE profile_pet IS NOT NULL;
CREATE OR REPLACE FUNCTION public.jeton_balance() RETURNS integer LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT (100+public.profile_xp(auth.uid())+coalesce((SELECT total_claimed FROM public.daily_jeton_claims WHERE user_id=auth.uid()),0)-coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id=auth.uid()),0)-coalesce((SELECT sum(price) FROM public.pet_purchases WHERE user_id=auth.uid()),0))::integer
$$;
CREATE OR REPLACE FUNCTION public.buy_pet(_pet integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _pet NOT BETWEEN 1 AND 25 OR _pet IS NULL THEN RAISE EXCEPTION 'Geçersiz pet'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS(SELECT 1 FROM public.pet_purchases WHERE user_id=uid AND pet=_pet) THEN RAISE EXCEPTION 'Bu pet zaten sende'; END IF;
 balance:=public.jeton_balance();
 IF balance<100 THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.pet_purchases(user_id,pet,price) VALUES(uid,_pet,100);
 RETURN balance-100;
END $$;
REVOKE EXECUTE ON FUNCTION public.buy_pet(integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.buy_pet(integer) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.buy_frame(_frame integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); cost integer:=public.frame_price(_frame); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF cost IS NULL THEN RAISE EXCEPTION 'Geçersiz çerçeve'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.frame_purchases WHERE user_id=uid AND frame=_frame) THEN RAISE EXCEPTION 'Bu çerçeve zaten sende'; END IF;
 balance:=public.jeton_balance();
 IF balance<cost THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.frame_purchases(user_id,frame,price) VALUES(uid,_frame,cost); RETURN balance-cost;
END $$;
CREATE OR REPLACE FUNCTION public.check_profile_pet() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.profile_pet IS NULL THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND NEW.profile_pet IS NOT DISTINCT FROM OLD.profile_pet THEN RETURN NEW; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.pet_purchases WHERE user_id=NEW.id AND pet=NEW.profile_pet) THEN RAISE EXCEPTION 'Bu peti önce satın almalısın'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER profiles_check_pet BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.check_profile_pet();
CREATE TABLE public.audio_calls (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), caller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE CHECK(recipient_id<>caller_id), status text NOT NULL DEFAULT 'ringing' CHECK(status IN ('ringing','accepted','ended','declined')), offer text NOT NULL, answer text, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE ON public.audio_calls TO authenticated; GRANT ALL ON public.audio_calls TO service_role;
ALTER TABLE public.audio_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read calls" ON public.audio_calls FOR SELECT TO authenticated USING(caller_id=(select auth.uid()) OR recipient_id=(select auth.uid()));
CREATE POLICY "Caller starts calls" ON public.audio_calls FOR INSERT TO authenticated WITH CHECK(caller_id=(select auth.uid()) AND status='ringing' AND answer IS NULL);
CREATE POLICY "Participants update calls" ON public.audio_calls FOR UPDATE TO authenticated USING(caller_id=(select auth.uid()) OR recipient_id=(select auth.uid())) WITH CHECK(caller_id=(select auth.uid()) OR recipient_id=(select auth.uid()));
CREATE INDEX audio_calls_caller_idx ON public.audio_calls(caller_id,created_at DESC);
CREATE INDEX audio_calls_recipient_idx ON public.audio_calls(recipient_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.validate_audio_call_update() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.id<>OLD.id OR NEW.caller_id<>OLD.caller_id OR NEW.recipient_id<>OLD.recipient_id OR NEW.offer<>OLD.offer OR NEW.created_at<>OLD.created_at THEN RAISE EXCEPTION 'Arama katılımcıları değiştirilemez'; END IF;
 IF OLD.status IN ('ended','declined') THEN RAISE EXCEPTION 'Arama sona erdi'; END IF;
 IF NEW.answer IS DISTINCT FROM OLD.answer AND (auth.uid()<>OLD.recipient_id OR OLD.answer IS NOT NULL) THEN RAISE EXCEPTION 'Yanıt yalnızca alıcı tarafından verilebilir'; END IF;
 IF NEW.status IN ('accepted','declined') AND auth.uid()<>OLD.recipient_id THEN RAISE EXCEPTION 'Yalnızca alıcı aramayı yanıtlayabilir'; END IF;
 IF NEW.status='accepted' AND NEW.answer IS NULL THEN RAISE EXCEPTION 'Arama yanıtı eksik'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER audio_call_update BEFORE UPDATE ON public.audio_calls FOR EACH ROW EXECUTE FUNCTION public.validate_audio_call_update();