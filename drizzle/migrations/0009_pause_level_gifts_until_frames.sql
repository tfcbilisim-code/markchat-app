CREATE OR REPLACE FUNCTION public.open_level_gift(_level integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 RAISE EXCEPTION 'Hediye çerçeveleri hazırlanıyor; kutu açma henüz başlamadı';
END $$;
COMMENT ON FUNCTION public.open_level_gift(integer) IS 'Gift opening is paused until user-supplied reward frames are configured; no partial jeton-only rewards.';