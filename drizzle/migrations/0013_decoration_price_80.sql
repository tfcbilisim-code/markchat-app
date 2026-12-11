CREATE OR REPLACE FUNCTION public.buy_decoration(_decoration integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); balance integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF _decoration IS NULL OR _decoration NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Geçersiz dekorasyon'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 IF EXISTS (SELECT 1 FROM public.decoration_purchases WHERE user_id = uid AND decoration = _decoration) THEN RAISE EXCEPTION 'Bu dekorasyon zaten sende'; END IF;
 balance := public.jeton_balance();
 IF balance < 80 THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.decoration_purchases(user_id, decoration, price) VALUES (uid, _decoration, 80);
 RETURN balance - 80;
END $$;