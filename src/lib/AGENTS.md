# src/lib

- Profile covers and About backgrounds are independent fields on `profiles`; curated scenes resolve through `profile-backgrounds.ts` and uploads through signed media URLs. Why: changing one background must not replace the other or make uploads public.

- Embedded broadcast announcements use `live_streams` via `data.ts`, with owner-only writes, ban/block RLS and six-hour expiry. Why: public links persist safely without a media relay or stale indefinite listings.
- `streaming.ts` accepts public YouTube/Facebook video and Twitch/Kick/TikTok channel links, constructing approved players except TikTok (external LIVE link only); never accept RTMP keys or iframe markup. Why: provider limits and stream secrets must be respected.
- EmbeddedPlayer loads third-party content only on request, supplies Twitch parent domains and respects provider minimum dimensions with an external-link fallback. Why: privacy, iframe verification and mobile playback restrictions.
- Game rooms are rows in `game_rooms` (one per host and game, six-hour expiry, RLS like `live_streams`), validated by `src/lib/game-rooms.ts`; they only share an address, code or map link. Why: a website cannot bridge LAN traffic, and only checked targets may become links.
- The home Keşfet tab orders its mixed content with `mixDiscover` (`src/lib/discover.ts`). Why: one tested rule for interleaving.
