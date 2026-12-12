# src/lib

- Profile covers and About backgrounds are independent fields on `profiles`; curated scenes resolve through `profile-backgrounds.ts` and uploads through signed media URLs. Why: changing one background must not replace the other or make uploads public.

- Live streaming uses `streaming.functions.ts` (caller-verified RPC), `streaming.server.ts` (secret-backed LiveKit SDK), and `streaming.ts` (client-safe destination validation); rooms are derived only from the authenticated user ID. Why: browsers must not control other users’ streams or expose server keys.
- Streaming destinations are transient and limited to the providers in `STREAM_PLATFORMS` (TikTok by domain suffix); never log or persist full RTMP addresses or return provider errors. Why: addresses contain private stream keys and arbitrary destinations create an outbound-request risk.
- New stream preparation/start checks `is_banned`; stopping remains available to an authenticated suspended user for their own room. Why: suspended users cannot publish but must be able to stop an existing broadcast.
- A stream is "live in MarkChat" only through LiveKit room metadata written by `startStream`; the home list (`listLive`) and watch-only viewer tokens (`watchLive`) read it server-side, nothing is stored in the database. Why: a browser cannot fake being on air, and viewers can never publish.
- Stream text overlays (`stream-overlay.ts`) are drawn into the published video by `stream-canvas.ts` (worker-driven canvas), not sent as data. Why: the same picture reaches every platform and MarkChat viewers, and keeps running while the tab is in the background.
- Stream start requires at least one external destination in both the shared schema and server helper; MarkChat live metadata is written only after external egress starts. Why: standalone MarkChat broadcasting is not allowed.
