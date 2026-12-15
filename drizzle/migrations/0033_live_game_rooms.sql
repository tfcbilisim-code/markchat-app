ALTER TABLE public.game_rooms DROP CONSTRAINT game_rooms_game_check;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_game_check CHECK (game IN ('minecraft','roblox','among_us','brawl_stars','cs2','valorant','lol','pubg_mobile','mobile_legends','clash_royale','clash_of_clans','gacha_life','irl'));
ALTER TABLE public.game_rooms DROP CONSTRAINT game_rooms_check;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_check CHECK (
  (game = 'minecraft' AND ((length(target) <= 260 AND target ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?:[0-9]{1,5}$') OR (target = '' AND gamertag IS NOT NULL)))
  OR (game = 'roblox' AND (target ~ '^[0-9]{1,20}$' OR target ~ '^share:[A-Za-z0-9]{6,64}:[A-Za-z]{1,40}$'))
  OR (game = 'among_us' AND target ~ '^([A-Z]{4}|[A-Z]{6})$')
  OR (game IN ('brawl_stars','cs2','valorant','lol','pubg_mobile','mobile_legends','clash_royale','clash_of_clans','gacha_life','irl') AND char_length(target) <= 120 AND target !~ '[[:cntrl:]]')
);

ALTER TABLE public.game_rooms
  ADD COLUMN poster_path text,
  ADD COLUMN background text NOT NULL DEFAULT 'plain',
  ADD COLUMN background_path text,
  ADD COLUMN visitors integer NOT NULL DEFAULT 0,
  ADD COLUMN popularity integer NOT NULL DEFAULT 0;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_background_check CHECK (background IN ('plain','orange','forest','ocean'));
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_media_check CHECK (
  (poster_path IS NULL OR (poster_path LIKE host_id::text || '/%' AND length(poster_path) <= 200))
  AND (background_path IS NULL OR (background_path LIKE host_id::text || '/%' AND length(background_path) <= 200)));
CREATE INDEX game_rooms_popularity_idx ON public.game_rooms(popularity DESC, created_at DESC);

-- Counters belong to the database: a new room always starts at zero.
CREATE FUNCTION public.reset_room_counters() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.visitors := 0; NEW.popularity := 0; RETURN NEW; END $$;
CREATE TRIGGER reset_room_counters BEFORE INSERT ON public.game_rooms FOR EACH ROW EXECUTE FUNCTION public.reset_room_counters();

GRANT UPDATE (poster_path, background, background_path) ON public.game_rooms TO authenticated;
CREATE POLICY "Host edits own room" ON public.game_rooms FOR UPDATE TO authenticated USING (host_id = (select auth.uid())) WITH CHECK (host_id = (select auth.uid()));

-- Rooms the caller hosts or moderates.
CREATE TABLE public.game_room_moderators (
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);
CREATE INDEX game_room_moderators_user_idx ON public.game_room_moderators(user_id, room_id);

CREATE FUNCTION public.my_moderated_room_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.game_rooms WHERE host_id = auth.uid()
  UNION SELECT room_id FROM public.game_room_moderators WHERE user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.my_moderated_room_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_moderated_room_ids() TO authenticated, service_role;

GRANT SELECT, INSERT, DELETE ON public.game_room_moderators TO authenticated;
GRANT ALL ON public.game_room_moderators TO service_role;
ALTER TABLE public.game_room_moderators ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read moderators of visible rooms" ON public.game_room_moderators FOR SELECT TO authenticated USING (room_id IN (SELECT id FROM public.game_rooms));
CREATE POLICY "Host adds moderators" ON public.game_room_moderators FOR INSERT TO authenticated WITH CHECK (user_id <> (select auth.uid()) AND room_id IN (SELECT id FROM public.game_rooms WHERE host_id = (select auth.uid())));
CREATE POLICY "Host removes moderators" ON public.game_room_moderators FOR DELETE TO authenticated USING (room_id IN (SELECT id FROM public.game_rooms WHERE host_id = (select auth.uid())));
CREATE POLICY "Banned accounts are blocked" ON public.game_room_moderators AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.game_room_moderators FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

-- Visits: one per player and room; each one raises the room's popularity.
CREATE TABLE public.game_room_visits (
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);
CREATE INDEX game_room_visits_user_idx ON public.game_room_visits(user_id);
GRANT SELECT, INSERT ON public.game_room_visits TO authenticated;
GRANT ALL ON public.game_room_visits TO service_role;
ALTER TABLE public.game_room_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own visits" ON public.game_room_visits FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Record own visit" ON public.game_room_visits FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND room_id IN (SELECT id FROM public.game_rooms WHERE expires_at > now()));
CREATE POLICY "Banned accounts are blocked" ON public.game_room_visits AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.game_room_visits FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

CREATE FUNCTION public.count_room_visit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.game_rooms SET visitors = visitors + 1, popularity = LEAST(popularity::bigint + 100, 2000000000)::integer
   WHERE id = NEW.room_id AND host_id <> NEW.user_id;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.count_room_visit() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER count_room_visit AFTER INSERT ON public.game_room_visits FOR EACH ROW EXECUTE FUNCTION public.count_room_visit();

-- Room chat.
CREATE TABLE public.game_room_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 500),
  image_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (btrim(content) <> '' OR image_path IS NOT NULL),
  CHECK (image_path IS NULL OR (image_path LIKE sender_id::text || '/%' AND length(image_path) <= 200))
);
CREATE INDEX game_room_messages_room_idx ON public.game_room_messages(room_id, created_at DESC);
CREATE INDEX game_room_messages_sender_idx ON public.game_room_messages(sender_id);
GRANT SELECT, INSERT, DELETE ON public.game_room_messages TO authenticated;
GRANT ALL ON public.game_room_messages TO service_role;
ALTER TABLE public.game_room_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read messages of visible rooms" ON public.game_room_messages FOR SELECT TO authenticated USING (room_id IN (SELECT id FROM public.game_rooms));
CREATE POLICY "Write in open rooms" ON public.game_room_messages FOR INSERT TO authenticated WITH CHECK (sender_id = (select auth.uid()) AND room_id IN (SELECT id FROM public.game_rooms WHERE expires_at > now()));
CREATE POLICY "Senders and moderators delete room messages" ON public.game_room_messages FOR DELETE TO authenticated USING (sender_id = (select auth.uid()) OR room_id IN (SELECT public.my_moderated_room_ids()));
CREATE POLICY "Banned accounts are blocked" ON public.game_room_messages AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.game_room_messages FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

-- Voice chat seats: at most five live speakers per room.
CREATE TABLE public.game_room_speakers (
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);
CREATE INDEX game_room_speakers_user_idx ON public.game_room_speakers(user_id);
GRANT SELECT, INSERT, DELETE ON public.game_room_speakers TO authenticated;
GRANT UPDATE (seen_at) ON public.game_room_speakers TO authenticated;
GRANT ALL ON public.game_room_speakers TO service_role;
ALTER TABLE public.game_room_speakers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read speakers of visible rooms" ON public.game_room_speakers FOR SELECT TO authenticated USING (room_id IN (SELECT id FROM public.game_rooms));
CREATE POLICY "Take own seat" ON public.game_room_speakers FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND room_id IN (SELECT id FROM public.game_rooms WHERE expires_at > now()));
CREATE POLICY "Keep own seat" ON public.game_room_speakers FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Leave or be removed from a seat" ON public.game_room_speakers FOR DELETE TO authenticated USING (user_id = (select auth.uid()) OR room_id IN (SELECT public.my_moderated_room_ids()));
CREATE POLICY "Banned accounts are blocked" ON public.game_room_speakers AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.game_room_speakers FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

CREATE FUNCTION public.check_room_seat() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM 1 FROM public.game_rooms WHERE id = NEW.room_id FOR UPDATE;
    DELETE FROM public.game_room_speakers WHERE room_id = NEW.room_id AND seen_at < now() - interval '40 seconds';
    IF (SELECT count(*) FROM public.game_room_speakers WHERE room_id = NEW.room_id) >= 5 THEN
      RAISE EXCEPTION 'Sesli sohbet dolu: aynı anda en fazla 5 kişi konuşabilir';
    END IF;
    NEW.joined_at := now();
  END IF;
  NEW.seen_at := now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.check_room_seat() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER check_room_seat BEFORE INSERT OR UPDATE ON public.game_room_speakers FOR EACH ROW EXECUTE FUNCTION public.check_room_seat();

-- Short-lived connection details two speakers exchange.
CREATE TABLE public.game_room_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  from_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('offer','answer')),
  sdp text NOT NULL CHECK (length(sdp) BETWEEN 1 AND 20000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_id <> to_id)
);
CREATE INDEX game_room_signals_to_idx ON public.game_room_signals(to_id, room_id, created_at);
CREATE INDEX game_room_signals_from_idx ON public.game_room_signals(from_id);
CREATE INDEX game_room_signals_room_idx ON public.game_room_signals(room_id);
GRANT SELECT, INSERT, DELETE ON public.game_room_signals TO authenticated;
GRANT ALL ON public.game_room_signals TO service_role;
ALTER TABLE public.game_room_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read signals sent to me" ON public.game_room_signals FOR SELECT TO authenticated USING (to_id = (select auth.uid()));
CREATE POLICY "Speakers signal each other" ON public.game_room_signals FOR INSERT TO authenticated WITH CHECK (
  from_id = (select auth.uid())
  AND room_id IN (SELECT room_id FROM public.game_room_speakers WHERE user_id = (select auth.uid()))
  AND (room_id, to_id) IN (SELECT room_id, user_id FROM public.game_room_speakers));
CREATE POLICY "Clear own signals" ON public.game_room_signals FOR DELETE TO authenticated USING (to_id = (select auth.uid()) OR from_id = (select auth.uid()));
CREATE POLICY "Banned accounts are blocked" ON public.game_room_signals AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (select public.is_banned())) WITH CHECK (NOT (select public.is_banned()));
CREATE TRIGGER block_guest_writes BEFORE INSERT OR UPDATE OR DELETE ON public.game_room_signals FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

-- Gifts sent inside a room.
ALTER TABLE public.jeton_gifts ADD COLUMN room_id uuid REFERENCES public.game_rooms(id) ON DELETE SET NULL;
CREATE INDEX jeton_gifts_room_idx ON public.jeton_gifts(room_id, created_at DESC) WHERE room_id IS NOT NULL;
ALTER POLICY "Participants read jeton gifts" ON public.jeton_gifts USING (
  sender_id = (select auth.uid()) OR recipient_id = (select auth.uid())
  OR (room_id IS NOT NULL AND room_id IN (SELECT id FROM public.game_rooms)));

CREATE FUNCTION public.gift_room(_room uuid, _amount integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); balance integer; host uuid;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Oturum bulunamadı'; END IF;
 IF public.is_banned() THEN RAISE EXCEPTION 'Hesabın engellendi'; END IF;
 IF _amount IS NULL OR _amount < 1 THEN RAISE EXCEPTION 'En az 1 jeton gönderebilirsin'; END IF;
 IF _amount > 100000 THEN RAISE EXCEPTION 'Tek seferde en fazla 100.000 jeton gönderebilirsin'; END IF;
 PERFORM 1 FROM public.profiles WHERE id = uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil bulunamadı'; END IF;
 SELECT host_id INTO host FROM public.game_rooms WHERE id = _room AND expires_at > now();
 IF host IS NULL THEN RAISE EXCEPTION 'Oda kapanmış'; END IF;
 IF host = uid THEN RAISE EXCEPTION 'Kendi odana hediye gönderemezsin'; END IF;
 IF public.blocked_with(host) THEN RAISE EXCEPTION 'Bu odaya hediye gönderemezsin'; END IF;
 balance := public.jeton_balance();
 IF balance < _amount THEN RAISE EXCEPTION 'Yeterli jetonun yok'; END IF;
 INSERT INTO public.jeton_gifts(sender_id, recipient_id, amount, room_id) VALUES (uid, host, _amount, _room);
 UPDATE public.game_rooms SET popularity = LEAST(popularity::bigint + _amount, 2000000000)::integer WHERE id = _room;
 RETURN balance - _amount;
END $$;
REVOKE EXECUTE ON FUNCTION public.gift_room(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gift_room(uuid, integer) TO authenticated, service_role;