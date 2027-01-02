-- Activity and profile privacy controls
ALTER TABLE public.profiles
  ADD COLUMN hide_activity boolean NOT NULL DEFAULT false,
  ADD COLUMN hide_profile_game boolean NOT NULL DEFAULT false,
  ADD COLUMN hide_read_receipts boolean NOT NULL DEFAULT false,
  ADD COLUMN hide_last_played_game boolean NOT NULL DEFAULT false,
  ADD COLUMN activity_visibility text NOT NULL DEFAULT 'everyone'
    CHECK (activity_visibility IN ('followers', 'everyone', 'nobody'));

COMMENT ON COLUMN public.profiles.hide_activity IS 'When true, hide the profile online/offline indicator from other players.';
COMMENT ON COLUMN public.profiles.hide_profile_game IS 'When true, hide the favorite games section on the public profile.';
COMMENT ON COLUMN public.profiles.hide_read_receipts IS 'When true, do not set read_at when opening a direct-message thread.';
COMMENT ON COLUMN public.profiles.hide_last_played_game IS 'Preference to hide the last played game when that activity is displayed.';
COMMENT ON COLUMN public.profiles.activity_visibility IS 'Who can see the profile activity indicator: followers, everyone, or nobody.';
