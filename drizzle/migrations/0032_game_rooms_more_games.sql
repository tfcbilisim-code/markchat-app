ALTER TABLE public.game_rooms DROP CONSTRAINT game_rooms_game_check;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_game_check CHECK (game IN ('minecraft','roblox','among_us','brawl_stars','cs2','valorant','lol','pubg_mobile','mobile_legends','clash_royale'));
ALTER TABLE public.game_rooms DROP CONSTRAINT game_rooms_check;
ALTER TABLE public.game_rooms ADD CONSTRAINT game_rooms_check CHECK (
  (game = 'minecraft' AND ((length(target) <= 260 AND target ~ '^[a-z0-9]([a-z0-9.-]*[a-z0-9])?:[0-9]{1,5}$') OR (target = '' AND gamertag IS NOT NULL)))
  OR (game = 'roblox' AND (target ~ '^[0-9]{1,20}$' OR target ~ '^share:[A-Za-z0-9]{6,64}:[A-Za-z]{1,40}$'))
  OR (game = 'among_us' AND target ~ '^([A-Z]{4}|[A-Z]{6})$')
  OR (game IN ('brawl_stars','cs2','valorant','lol','pubg_mobile','mobile_legends','clash_royale') AND char_length(target) BETWEEN 1 AND 120 AND target !~ '[[:cntrl:]]')
);