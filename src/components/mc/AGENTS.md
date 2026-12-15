# src/components/mc

- ApkDownload uses a same-origin public APK and hides in installed display modes or Android app referrers. Why: browser visitors can download without Drive sign-in; installed apps need no download card.

- SidebarMenu renders the reference-screenshot rows (icons under `src/assets/navigation/menu-*`) on every screen and adds the main sections only on desktop (`main` prop); SidebarProfile owns top gift/wallet controls and the full-bleed profile header. Why: mobile has the bottom bar, desktop does not.
- Each avatar frame carries a measured `scale` and ring centre (`cx`, `cy`) in `src/lib/frames.ts`; UserAvatar positions the image from them. Why: ornaments make the rings off-centre, so centring the image leaves a gap around the photo.

- Curated public gamer avatars use stable `preset:` references resolved through `src/lib/player-avatars.ts`; user uploads and older private presets still use signed media URLs. Why: public artwork needs no signed link and existing profile pictures remain unchanged.
- MobileFeedGestures owns phone-only feed pulls/swipes; thresholds live in mobile-gestures.ts, tabs stay in URL state, interactive/scrollable children are excluded. Why: touch scrolling must not accidentally activate controls or navigate.
- MobileFeedGestures shows no visible text, only a spinner while pulling or refreshing (status text is screen-reader only). Why: the owner wants no refresh wording on the home screen.
- Buying stays in the market; `OwnedItems` in the profile editor only wears or removes what is owned. Why: one place charges, the editor cannot grant items.

- Home order lives in `HomeTop` (banner, online players, greeting, feed-video strip, room grid); tabs and posts follow in `akis.tsx`. Feed videos are ordinary posts with a video, shared through Composer `video` mode. Why: one post model, one home layout.
- Room games are the `ROOM_GAMES` list in `src/lib/game-rooms.ts` (logos in `src/assets/games/logo-*`, corners pre-rounded 10%%); games without a checked join format store optional free-text room info, and the `game_rooms` constraints must list the same games. Why: the database rejects a game or target the list does not know.
- `useRoomVoice` lives at room-page level and `RoomVoicePanel` only renders it. Why: switching room tabs must not hang up the voice chat.
