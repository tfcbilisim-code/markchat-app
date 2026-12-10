CREATE TABLE public.communities (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 60), description text NOT NULL DEFAULT '' CHECK (char_length(description)<=500), kind text NOT NULL DEFAULT 'community' CHECK (kind IN ('group','community')), game text, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.communities TO authenticated;
GRANT ALL ON public.communities TO service_role;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members discover communities" ON public.communities FOR SELECT TO authenticated USING (true);
CREATE POLICY "Owners create communities" ON public.communities FOR INSERT TO authenticated WITH CHECK(owner_id=(select auth.uid()));
CREATE POLICY "Owners edit communities" ON public.communities FOR UPDATE TO authenticated USING(owner_id=(select auth.uid())) WITH CHECK(owner_id=(select auth.uid()));
CREATE POLICY "Owners delete communities" ON public.communities FOR DELETE TO authenticated USING(owner_id=(select auth.uid()));
CREATE INDEX communities_owner_idx ON public.communities(owner_id);
CREATE TABLE public.community_members (
 community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE, user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(community_id,user_id)
);
GRANT SELECT,INSERT,DELETE ON public.community_members TO authenticated;
GRANT ALL ON public.community_members TO service_role;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own membership" ON public.community_members FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE POLICY "Users join communities" ON public.community_members FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY "Users leave communities" ON public.community_members FOR DELETE TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX community_members_user_idx ON public.community_members(user_id,community_id);
CREATE TABLE public.community_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE, sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, content text NOT NULL CHECK(char_length(content) BETWEEN 1 AND 2000), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,DELETE ON public.community_messages TO authenticated;
GRANT ALL ON public.community_messages TO service_role;
ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read group messages" ON public.community_messages FOR SELECT TO authenticated USING(community_id IN (SELECT community_id FROM public.community_members WHERE user_id=(select auth.uid())));
CREATE POLICY "Members send group messages" ON public.community_messages FOR INSERT TO authenticated WITH CHECK(sender_id=(select auth.uid()) AND community_id IN (SELECT community_id FROM public.community_members WHERE user_id=(select auth.uid())));
CREATE POLICY "Senders delete group messages" ON public.community_messages FOR DELETE TO authenticated USING(sender_id=(select auth.uid()));
CREATE INDEX community_messages_room_idx ON public.community_messages(community_id,created_at DESC);
CREATE INDEX community_messages_sender_idx ON public.community_messages(sender_id);
ALTER TABLE public.messages ADD COLUMN sticker_id smallint CHECK(sticker_id BETWEEN 1 AND 25);
CREATE TABLE public.chat_preferences (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, other_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, background text NOT NULL DEFAULT 'plain' CHECK(background IN ('plain','orange','forest','ocean')), image_path text, PRIMARY KEY(user_id,other_id)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.chat_preferences TO authenticated;
GRANT ALL ON public.chat_preferences TO service_role;
ALTER TABLE public.chat_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read chat preferences" ON public.chat_preferences FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE POLICY "Users create chat preferences" ON public.chat_preferences FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY "Users edit chat preferences" ON public.chat_preferences FOR UPDATE TO authenticated USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY "Users delete chat preferences" ON public.chat_preferences FOR DELETE TO authenticated USING(user_id=(select auth.uid()));
CREATE INDEX chat_preferences_other_idx ON public.chat_preferences(other_id);