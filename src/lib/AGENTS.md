# src/lib

- Profile covers and About backgrounds are independent fields on `profiles`; curated scenes resolve through `profile-backgrounds.ts` and uploads through signed media URLs. Why: changing one background must not replace the other or make uploads public.

- Live streaming uses `streaming.functions.ts` (caller-verified RPC), `streaming.server.ts` (secret-backed LiveKit SDK), and `streaming.ts` (client-safe destination validation); rooms are derived only from the authenticated user ID. Why: browsers must not control other users’ streams or expose server keys.
- Streaming destinations are transient and limited to the three supported providers; never log or persist full RTMP addresses or return provider errors. Why: addresses contain private stream keys and arbitrary destinations create an outbound-request risk.
- New stream preparation/start checks `is_banned`; stopping remains available to an authenticated suspended user for their own room. Why: suspended users cannot publish but must be able to stop an existing broadcast.
