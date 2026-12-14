CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  guest boolean := coalesce(NEW.is_anonymous, false);
  wanted text := lower(coalesce(NEW.raw_user_meta_data->>'username', ''));
  picked_avatar text := NEW.raw_user_meta_data->>'avatar';
  picked_cover text := NEW.raw_user_meta_data->>'cover';
  chosen boolean;
BEGIN
  -- Sign-up metadata is typed by the visitor: accept only a valid free username and catalog pictures.
  chosen := NOT guest AND wanted ~ '^[a-z0-9_]{3,20}$'
    AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE username = wanted);
  IF picked_avatar IS NULL OR picked_avatar NOT IN ('preset:player-orange', 'preset:player-blue', 'preset:player-masked', 'preset:player-green', 'preset:player-gold') THEN
    picked_avatar := NULL;
  END IF;
  IF picked_cover IS NULL OR picked_cover NOT IN ('preset:scene-sunset', 'preset:scene-arena', 'preset:scene-forest', 'preset:scene-valley', 'preset:scene-track', 'preset:scene-galaxy') THEN
    picked_cover := NULL;
  END IF;
  INSERT INTO public.profiles (id, username, display_name, avatar_url, cover_url, is_guest, onboarded)
  VALUES (
    NEW.id,
    CASE WHEN chosen THEN wanted ELSE 'oyuncu_' || substr(replace(NEW.id::text, '-', ''), 1, 10) END,
    CASE WHEN guest THEN 'Misafir' WHEN chosen THEN wanted
      ELSE left(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(coalesce(NEW.email, ''), '@', 1), 'Oyuncu'), 40) END,
    coalesce(picked_avatar, NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
    picked_cover,
    guest,
    chosen
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN unique_violation THEN
  -- Two sign-ups raced for the same username: keep the account, fall back to the automatic name.
  INSERT INTO public.profiles (id, username, display_name, avatar_url, cover_url, is_guest)
  VALUES (NEW.id, 'oyuncu_' || substr(replace(NEW.id::text, '-', ''), 1, 10), 'Oyuncu', picked_avatar, picked_cover, guest)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.username_available(_username text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT lower(_username) ~ '^[a-z0-9_]{3,20}$'
    AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE username = lower(_username));
$function$;
REVOKE EXECUTE ON FUNCTION public.username_available(text) FROM public;
GRANT EXECUTE ON FUNCTION public.username_available(text) TO anon, authenticated, service_role;

ALTER TABLE public.chat_preferences DROP CONSTRAINT chat_preferences_background_check;
ALTER TABLE public.chat_preferences ADD CONSTRAINT chat_preferences_background_check
  CHECK (background = ANY (ARRAY['plain','orange','forest','ocean','aurora','sunset','galaxy','snow','hearts','neon']));
ALTER TABLE public.community_channels DROP CONSTRAINT community_channels_background_check;
ALTER TABLE public.community_channels ADD CONSTRAINT community_channels_background_check
  CHECK (background = ANY (ARRAY['plain','orange','forest','ocean','aurora','sunset','galaxy','snow','hearts','neon']));