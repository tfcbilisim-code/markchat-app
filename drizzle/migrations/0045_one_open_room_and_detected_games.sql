CREATE OR REPLACE FUNCTION public.is_builtin_game(_game text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT _game = ANY (ARRAY['minecraft','roblox','among_us','brawl_stars','cs2','valorant','lol','pubg_mobile','mobile_legends','clash_royale','clash_of_clans','gacha_life','irl'])
$$;

CREATE TABLE public.games (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9][a-z0-9_]{1,59}$'),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 60 AND label !~ '[[:cntrl:]]'),
  package_name text NOT NULL UNIQUE CHECK (package_name ~ '^[A-Za-z0-9_.]{3,150}$'),
  icon_path text CHECK (icon_path IS NULL OR (icon_path ~ '^[0-9a-f-]{36}/' AND length(icon_path) <= 200)),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX games_created_by_idx ON public.games (created_by);
CREATE INDEX games_created_at_idx ON public.games (created_at, slug);
GRANT SELECT, DELETE ON public.games TO authenticated;
GRANT ALL ON public.games TO service_role;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Banned accounts are blocked" ON public.games AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (SELECT public.is_banned())) WITH CHECK (NOT (SELECT public.is_banned()));
CREATE POLICY "Signed-in users read games" ON public.games FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins remove games" ON public.games FOR DELETE TO authenticated USING (public.has_role((SELECT auth.uid()), 'admin'));

CREATE OR REPLACE FUNCTION public.register_detected_game(_package_name text, _label text, _icon_path text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  s text;
  l text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Giriş yapmalısın'; END IF;
  IF public.is_banned() OR public.is_guest() THEN RAISE EXCEPTION 'Bu hesap oyun ekleyemez'; END IF;
  IF _package_name IS NULL OR _package_name !~ '^[A-Za-z0-9_.]{3,150}$' THEN RAISE EXCEPTION 'Geçersiz oyun'; END IF;
  s := left(btrim(regexp_replace(lower(_package_name), '[^a-z0-9]+', '_', 'g'), '_'), 60);
  l := btrim(regexp_replace(coalesce(_label, ''), '\s+', ' ', 'g'));
  IF s !~ '^[a-z0-9][a-z0-9_]{1,59}$' OR public.is_builtin_game(s) OR s IN ('all', 'tumu') THEN RAISE EXCEPTION 'Geçersiz oyun'; END IF;
  IF char_length(l) < 1 OR char_length(l) > 60 OR l ~ '[[:cntrl:]]' THEN RAISE EXCEPTION 'Geçersiz oyun adı'; END IF;
  IF _icon_path IS NOT NULL AND (_icon_path NOT LIKE me::text || '/%' OR length(_icon_path) > 200) THEN RAISE EXCEPTION 'Simge yalnızca kendi yüklediğin görsel olabilir'; END IF;
  PERFORM 1 FROM public.profiles WHERE id = me FOR UPDATE;
  IF _icon_path IS NOT NULL THEN
    UPDATE public.games SET icon_path = _icon_path WHERE slug = s AND icon_path IS NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM public.games WHERE slug = s OR package_name = _package_name) THEN RETURN s; END IF;
  IF (SELECT count(*) FROM public.games WHERE created_by = me) >= 40 THEN RAISE EXCEPTION 'Çok fazla oyun ekledin'; END IF;
  INSERT INTO public.games (slug, label, package_name, icon_path, created_by) VALUES (s, l, _package_name, _icon_path, me) ON CONFLICT DO NOTHING;
  RETURN s;
END $$;
REVOKE EXECUTE ON FUNCTION public.register_detected_game(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_detected_game(text, text, text) TO authenticated, service_role;

ALTER TABLE public.game_rooms DROP CONSTRAINT game_rooms_game_check;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_game_check CHECK (game ~ '^[a-z0-9][a-z0-9_]{1,59}$');
ALTER TABLE public.game_rooms DROP CONSTRAINT game_rooms_check;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_check CHECK (
  (game = 'minecraft' AND ((length(target) <= 260 AND target ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?:[0-9]{1,5}$') OR (target = '' AND gamertag IS NOT NULL)))
  OR (game = 'roblox' AND (target ~ '^[0-9]{1,20}$' OR target ~ '^share:[A-Za-z0-9]{6,64}:[A-Za-z]{1,40}$'))
  OR (game = 'among_us' AND target ~ '^([A-Z]{4}|[A-Z]{6})$')
  OR (game NOT IN ('minecraft', 'roblox', 'among_us') AND char_length(target) <= 120 AND target !~ '[[:cntrl:]]')
);
ALTER TABLE public.game_chat_messages DROP CONSTRAINT game_chat_messages_game_check;
ALTER TABLE public.game_chat_messages ADD CONSTRAINT game_chat_messages_game_check CHECK (game ~ '^[a-z0-9][a-z0-9_]{1,59}$');

CREATE OR REPLACE FUNCTION public.check_known_game() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_TABLE_NAME = 'game_chat_messages' AND NEW.game = 'all' THEN RETURN NEW; END IF;
  IF public.is_builtin_game(NEW.game) OR EXISTS (SELECT 1 FROM public.games g WHERE g.slug = NEW.game) THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Bu oyun listede yok';
END $$;
REVOKE EXECUTE ON FUNCTION public.check_known_game() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER check_known_game BEFORE INSERT OR UPDATE OF game ON public.game_rooms FOR EACH ROW EXECUTE FUNCTION public.check_known_game();
CREATE TRIGGER check_known_game BEFORE INSERT OR UPDATE OF game ON public.game_chat_messages FOR EACH ROW EXECUTE FUNCTION public.check_known_game();

CREATE OR REPLACE FUNCTION public.one_open_room() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = NEW.host_id FOR UPDATE;
  DELETE FROM public.game_rooms WHERE host_id = NEW.host_id AND expires_at <= now();
  IF EXISTS (SELECT 1 FROM public.game_rooms WHERE host_id = NEW.host_id) THEN
    RAISE EXCEPTION 'Zaten açık bir odan var. Yeni oda açmak için önce onu kapat.';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.one_open_room() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER one_open_room BEFORE INSERT ON public.game_rooms FOR EACH ROW EXECUTE FUNCTION public.one_open_room();