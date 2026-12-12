ALTER TABLE public.posts ADD COLUMN video_url text;
ALTER TABLE public.posts ADD CONSTRAINT posts_video_url_check CHECK (video_url IS NULL OR video_url ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{1,5}$');
ALTER TABLE public.posts DROP CONSTRAINT posts_check;
ALTER TABLE public.posts ADD CONSTRAINT posts_check CHECK (content <> '' OR image_url IS NOT NULL OR video_url IS NOT NULL);

ALTER TABLE public.game_rooms ADD COLUMN gamertag text;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_gamertag_check CHECK (gamertag IS NULL OR (game = 'minecraft' AND char_length(gamertag) BETWEEN 1 AND 24 AND gamertag !~ '[/\\?&%<>]'));
ALTER TABLE public.game_rooms DROP CONSTRAINT game_rooms_check;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_check CHECK (
  (game = 'minecraft' AND ((length(target) <= 260 AND target ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?:[0-9]{1,5}$') OR (target = '' AND gamertag IS NOT NULL)))
  OR (game = 'roblox' AND target ~ '^[0-9]{1,20}$')
  OR (game = 'among_us' AND target ~ '^([A-Z]{4}|[A-Z]{6})$')
);