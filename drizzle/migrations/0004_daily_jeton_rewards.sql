CREATE TABLE public.daily_jeton_claims (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_claim_at timestamptz NOT NULL,
  total_claimed integer NOT NULL DEFAULT 0 CHECK (total_claimed >= 0)
);
GRANT SELECT ON public.daily_jeton_claims TO authenticated;
GRANT ALL ON public.daily_jeton_claims TO service_role;
ALTER TABLE public.daily_jeton_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own daily jeton claim" ON public.daily_jeton_claims
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.jeton_balance()
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT (100 + public.profile_xp(auth.uid())
    + coalesce((SELECT total_claimed FROM public.daily_jeton_claims WHERE user_id = auth.uid()), 0)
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
    + coalesce((SELECT total_claimed FROM public.daily_jeton_claims WHERE user_id = uid), 0)
    - coalesce((SELECT sum(price) FROM public.frame_purchases WHERE user_id = uid), 0);
  IF balance < cost THEN
    RAISE EXCEPTION 'Yeterli jetonun yok';
  END IF;
  INSERT INTO public.frame_purchases (user_id, frame, price) VALUES (uid, _frame, cost);
  RETURN balance - cost;
END $$;

CREATE OR REPLACE FUNCTION public.daily_jeton_status()
RETURNS TABLE(last_claim_at timestamptz, next_claim_at timestamptz, reward integer)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT claim.last_claim_at,
    coalesce(claim.last_claim_at + interval '24 hours', now()),
    25
  FROM (SELECT 1) AS present
  LEFT JOIN public.daily_jeton_claims AS claim ON claim.user_id = auth.uid()
  WHERE auth.uid() IS NOT NULL
$$;

CREATE OR REPLACE FUNCTION public.claim_daily_jetons()
RETURNS TABLE(claimed boolean, balance integer, next_claim_at timestamptz, reward integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  claimed_at timestamptz;
  previous_claim timestamptz;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Oturum bulunamadı';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profil bulunamadı';
  END IF;
  SELECT claim.last_claim_at INTO previous_claim
    FROM public.daily_jeton_claims AS claim WHERE claim.user_id = uid;
  INSERT INTO public.daily_jeton_claims AS claim (user_id, last_claim_at, total_claimed)
    VALUES (uid, now(), 25)
    ON CONFLICT (user_id) DO UPDATE
      SET last_claim_at = now(), total_claimed = claim.total_claimed + 25
      WHERE claim.last_claim_at <= now() - interval '24 hours'
    RETURNING claim.last_claim_at INTO claimed_at;
  RETURN QUERY
    SELECT claimed_at IS NOT NULL, public.jeton_balance(),
      coalesce(claimed_at, previous_claim) + interval '24 hours', 25;
END $$;

REVOKE EXECUTE ON FUNCTION public.daily_jeton_status() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.claim_daily_jetons() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.daily_jeton_status() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_daily_jetons() TO authenticated, service_role;
