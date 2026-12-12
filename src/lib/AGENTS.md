# src/lib

- Profile covers and About backgrounds are independent fields on `profiles`; curated scenes resolve through `profile-backgrounds.ts` and uploads through signed media URLs. Why: changing one background must not replace the other or make uploads public.

- Broadcasting was removed on the user's request; the `live_streams` table is deprecated and unused, and `/canli-yayin` and `/yayin/$userId` only redirect. Why: do not rebuild streaming code against it.
- The tab's single screen recording lives in the module store `recording-session.ts` (pages and the bubble read it through `useRecording`), and `recording-pip.ts` opens the desktop always-on-top control window. Why: recording must survive navigation and be controllable from anywhere.
- Video editing rules (trim, speed, filters, caption, output size) live in `video-edit.ts`; `VideoEditor` re-encodes on the device with canvas + MediaRecorder and never uploads. Why: no media server, no stored video.
- Game rooms are rows in `game_rooms` (one per host and game, six-hour expiry, owner-only writes with ban/block RLS), validated by `src/lib/game-rooms.ts`; they only share an address, code, map link or (Minecraft) a Microsoft gamertag that links to the Xbox profile. Why: a website cannot bridge LAN traffic, and only checked targets may become links.
- The home Keşfet tab orders its mixed content with `mixDiscover` (`src/lib/discover.ts`). Why: one tested rule for interleaving.
- A post video is `posts.video_url` with its cover frame in `image_url` (rules in `video-post.ts`); video posts open in the bare swipe viewer `/videolar`. Why: feeds show a still and fetch no video until it is watched.
