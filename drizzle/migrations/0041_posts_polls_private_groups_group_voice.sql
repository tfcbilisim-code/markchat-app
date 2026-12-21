-- Posts: kinds (post, article, poll), article title, extra photos, poll options
ALTER TABLE public.posts
  ADD COLUMN kind text NOT NULL DEFAULT 'post',
  ADD COLUMN title text,
  ADD COLUMN image_urls text[] NOT NULL DEFAULT '{}',
  ADD COLUMN poll_options text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.posts DROP CONSTRAINT posts_content_check;
ALTER TABLE public.posts
  ADD CONSTRAINT posts_content_check CHECK (char_length(content) <= CASE WHEN kind = 'article' THEN 10000 ELSE 1000 END),
  ADD CONSTRAINT posts_kind_check CHECK (kind IN ('post', 'article', 'poll')),
  ADD CONSTRAINT posts_title_check CHECK ((title IS NULL OR char_length(title) BETWEEN 1 AND 120) AND (kind <> 'article' OR title IS NOT NULL)),
  ADD CONSTRAINT posts_image_urls_check CHECK (cardinality(image_urls) <= 3 AND (cardinality(image_urls) = 0 OR image_url IS NOT NULL)),
  ADD CONSTRAINT posts_poll_check CHECK ((kind = 'poll' AND cardinality(poll_options) BETWEEN 2 AND 4 AND content <> '') OR (kind <> 'poll' AND cardinality(poll_options) = 0));

CREATE OR REPLACE FUNCTION public.check_post_extras() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE item text;
BEGIN
  FOREACH item IN ARRAY NEW.image_urls LOOP
    IF item IS NULL OR item !~ '^[0-9a-f-]{36}/' OR item NOT LIKE NEW.author_id::text || '/%' THEN RAISE EXCEPTION 'Fotoğraf yalnızca kendi yüklediklerinden olabilir'; END IF;
  END LOOP;
  FOREACH item IN ARRAY NEW.poll_options LOOP
    IF item IS NULL OR char_length(btrim(item)) < 1 OR char_length(item) > 80 THEN RAISE EXCEPTION 'Anket seçenekleri 1-80 karakter olmalı'; END IF;
  END LOOP;
  IF TG_OP = 'UPDATE' AND (NEW.poll_options IS DISTINCT FROM OLD.poll_options OR NEW.kind <> OLD.kind) THEN RAISE EXCEPTION 'Gönderi türü ve anket seçenekleri değiştirilemez'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_post_extras BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.check_post_extras();

CREATE TABLE public.post_poll_votes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  choice smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
CREATE INDEX post_poll_votes_user_id_idx ON public.post_poll_votes (user_id);
GRANT SELECT, INSERT, DELETE ON public.post_poll_votes TO authenticated;
GRANT ALL ON public.post_poll_votes TO service_role;
ALTER TABLE public.post_poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Banned accounts are blocked" ON public.post_poll_votes AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (SELECT public.is_banned())) WITH CHECK (NOT (SELECT public.is_banned()));
CREATE POLICY "Read votes of visible posts" ON public.post_poll_votes FOR SELECT TO authenticated USING (post_id IN (SELECT id FROM public.posts));
CREATE POLICY "Vote as yourself on polls" ON public.post_poll_votes FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()) AND post_id IN (SELECT id FROM public.posts WHERE kind = 'poll'));
CREATE POLICY "Take back own vote" ON public.post_poll_votes FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE OR REPLACE FUNCTION public.check_poll_vote() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.choice < 0 OR NEW.choice >= (SELECT cardinality(poll_options) FROM public.posts WHERE id = NEW.post_id) THEN RAISE EXCEPTION 'Geçersiz anket seçeneği'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_poll_vote BEFORE INSERT ON public.post_poll_votes FOR EACH ROW EXECUTE FUNCTION public.check_poll_vote();
CREATE TRIGGER block_guest_writes BEFORE INSERT OR DELETE OR UPDATE ON public.post_poll_votes FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();

-- Groups are private: only members and the owner see them, only the owner adds or removes members
DROP POLICY "Members discover communities" ON public.communities;
CREATE POLICY "Communities are public, groups are for members" ON public.communities FOR SELECT TO authenticated
  USING (kind = 'community' OR owner_id = (SELECT auth.uid()) OR id IN (SELECT public.user_community_ids()));
DROP POLICY "Users join communities" ON public.community_members;
CREATE POLICY "Join communities, owners add group members" ON public.community_members FOR INSERT TO authenticated WITH CHECK (
  (user_id = (SELECT auth.uid()) AND community_id IN (SELECT id FROM public.communities WHERE kind = 'community' OR owner_id = (SELECT auth.uid())))
  OR (community_id IN (SELECT id FROM public.communities WHERE kind = 'group' AND owner_id = (SELECT auth.uid())) AND NOT public.blocked_with(user_id))
);
DROP POLICY "Users leave communities" ON public.community_members;
CREATE POLICY "Leave, or be removed from a group by its owner" ON public.community_members FOR DELETE TO authenticated USING (
  user_id = (SELECT auth.uid()) OR community_id IN (SELECT id FROM public.communities WHERE kind = 'group' AND owner_id = (SELECT auth.uid()))
);

CREATE OR REPLACE FUNCTION public.profile_communities(_profile uuid)
 RETURNS TABLE(id uuid, name text, kind text, game text, logo_path text, banner_path text, is_owner boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT c.id, c.name, c.kind, c.game, c.logo_path, c.banner_path, c.owner_id = _profile
  FROM public.communities c
  WHERE auth.uid() IS NOT NULL AND NOT public.is_banned() AND NOT public.blocked_with(_profile) AND c.kind = 'community'
    AND (c.owner_id = _profile OR c.id IN (SELECT m.community_id FROM public.community_members m WHERE m.user_id = _profile))
  ORDER BY (c.owner_id = _profile) DESC, c.created_at, c.id
  LIMIT 50
$function$;

-- Group voice chat: seats and connection details between seated members
CREATE TABLE public.community_voice_members (
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (community_id, user_id)
);
CREATE INDEX community_voice_members_user_id_idx ON public.community_voice_members (user_id);
CREATE TABLE public.community_voice_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  from_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('offer', 'answer')),
  sdp text NOT NULL CHECK (char_length(sdp) <= 20000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_voice_signals_to_idx ON public.community_voice_signals (to_id, community_id);
CREATE INDEX community_voice_signals_from_idx ON public.community_voice_signals (from_id);
CREATE INDEX community_voice_signals_community_idx ON public.community_voice_signals (community_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_voice_members TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.community_voice_signals TO authenticated;
GRANT ALL ON public.community_voice_members, public.community_voice_signals TO service_role;
ALTER TABLE public.community_voice_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_voice_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Banned accounts are blocked" ON public.community_voice_members AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (SELECT public.is_banned())) WITH CHECK (NOT (SELECT public.is_banned()));
CREATE POLICY "Banned accounts are blocked" ON public.community_voice_signals AS RESTRICTIVE FOR ALL TO authenticated USING (NOT (SELECT public.is_banned())) WITH CHECK (NOT (SELECT public.is_banned()));
CREATE POLICY "Members see who is in the voice chat" ON public.community_voice_members FOR SELECT TO authenticated USING (community_id IN (SELECT public.user_community_ids()));
CREATE POLICY "Members take their own seat" ON public.community_voice_members FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()) AND community_id IN (SELECT public.user_community_ids()));
CREATE POLICY "Members keep their own seat" ON public.community_voice_members FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()) AND community_id IN (SELECT public.user_community_ids()));
CREATE POLICY "Leave or be removed by the owner" ON public.community_voice_members FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()) OR community_id IN (SELECT id FROM public.communities WHERE owner_id = (SELECT auth.uid())));
CREATE POLICY "Read signals sent to me" ON public.community_voice_signals FOR SELECT TO authenticated USING (to_id = (SELECT auth.uid()));
CREATE POLICY "Seated members signal each other" ON public.community_voice_signals FOR INSERT TO authenticated WITH CHECK (
  from_id = (SELECT auth.uid())
  AND community_id IN (SELECT v.community_id FROM public.community_voice_members v WHERE v.user_id = (SELECT auth.uid()))
  AND (community_id, to_id) IN (SELECT v.community_id, v.user_id FROM public.community_voice_members v)
);
CREATE POLICY "Clear own signals" ON public.community_voice_signals FOR DELETE TO authenticated USING (to_id = (SELECT auth.uid()) OR from_id = (SELECT auth.uid()));
CREATE OR REPLACE FUNCTION public.check_community_voice_seat() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM 1 FROM public.communities WHERE id = NEW.community_id FOR UPDATE;
    DELETE FROM public.community_voice_members WHERE community_id = NEW.community_id AND seen_at < now() - interval '40 seconds';
    IF (SELECT count(*) FROM public.community_voice_members WHERE community_id = NEW.community_id) >= 8 THEN
      RAISE EXCEPTION 'Sesli sohbet dolu: aynı anda en fazla 8 kişi konuşabilir';
    END IF;
    NEW.joined_at := now();
  END IF;
  NEW.seen_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER check_community_voice_seat BEFORE INSERT OR UPDATE ON public.community_voice_members FOR EACH ROW EXECUTE FUNCTION public.check_community_voice_seat();
CREATE TRIGGER block_guest_writes BEFORE INSERT OR DELETE OR UPDATE ON public.community_voice_members FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();
CREATE TRIGGER block_guest_writes BEFORE INSERT OR DELETE OR UPDATE ON public.community_voice_signals FOR EACH STATEMENT EXECUTE FUNCTION public.block_guest_writes();