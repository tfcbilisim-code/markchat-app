CREATE TABLE public.frame_purchases (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  frame smallint NOT NULL,
  price integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, frame)
);
GRANT SELECT ON public.frame_purchases TO authenticated;
GRANT ALL ON public.frame_purchases TO service_role;
ALTER TABLE public.frame_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own frame purchases" ON public.frame_purchases
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.frame_price(_frame integer)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT (ARRAY[50,50,100,100,150,150,200,250,300,350,400,500,600,800,1000])[_frame]
$$;

CREATE OR REPLACE FUNCTION public.jeton_balance()
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT (100 + public.profile_xp(auth.uid())
    - coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id = auth.uid()), 0))::integer
$$;

CREATE OR REPLACE FUNCTION public.buy_frame(_frame integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  cost integer := public.frame_price(_frame);
  balance integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Oturum bulunamadı';
  END IF;
  IF cost IS NULL THEN
    RAISE EXCEPTION 'Geçersiz çerçeve';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.frame_purchases WHERE user_id = uid AND frame = _frame) THEN
    RAISE EXCEPTION 'Bu çerçeve zaten sende';
  END IF;
  balance := 100 + public.profile_xp(uid)
    - coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id = uid), 0);
  IF balance < cost THEN
    RAISE EXCEPTION 'Yeterli jetonun yok';
  END IF;
  INSERT INTO public.frame_purchases (user_id, frame, price) VALUES (uid, _frame, cost);
  RETURN balance - cost;
END $$;

REVOKE EXECUTE ON FUNCTION public.buy_frame(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.buy_frame(integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.check_avatar_frame()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.avatar_frame IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.avatar_frame IS NOT DISTINCT FROM OLD.avatar_frame THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.frame_purchases WHERE user_id = NEW.id AND frame = NEW.avatar_frame) THEN
    RAISE EXCEPTION 'Bu çerçeveyi önce satın almalısın';
  END IF;
  RETURN NEW;
END $$;