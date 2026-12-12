# src/lib

- Profile covers and About backgrounds are independent fields on `profiles`; curated scenes resolve through `profile-backgrounds.ts` and uploads through signed media URLs. Why: changing one background must not replace the other or make uploads public.

- Embedded broadcast announcements use `live_streams` via `data.ts`, with owner-only writes, ban/block RLS and six-hour expiry. Why: public links persist safely without a media relay or stale indefinite listings.
- `streaming.ts` accepts only public YouTube video/Twitch channel links and constructs approved iframe URLs; never accept RTMP keys or user-supplied iframe markup. Why: untrusted destinations and stream secrets must not be embedded or stored.
- EmbeddedPlayer loads third-party content only on request, supplies Twitch parent domains and respects provider minimum dimensions with an external-link fallback. Why: privacy, iframe verification and mobile playback restrictions.
