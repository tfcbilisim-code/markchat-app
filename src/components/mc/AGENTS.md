# src/components/mc

- ApkDownload uses a same-origin public APK and hides in installed display modes or Android app referrers. Why: browser visitors can download without Drive sign-in; installed apps need no download card.

- SidebarMenu renders the reference-screenshot rows (icons under `src/assets/navigation/menu-*`) on every screen and adds the main sections only on desktop (`main` prop); SidebarProfile owns top gift/wallet controls and the full-bleed profile header. Why: mobile has the bottom bar, desktop does not.
- Every avatar frame is drawn through `FrameShine` (`user-avatar.tsx`): a frosty sweep masked by the frame picture circles the ring every 4s and a few flakes drift past (styles `frame-*` in `src/styles.css`, off for reduced motion). Why: the owner wants all frames animated like the reference video.
- Home shows the winter night scene (`src/assets/winter/kis-gecesi.jpg`) in the banner and, dimmed, behind the top of the page (`WinterBackdrop`). Why: the owner's reference screenshot.
- Each avatar frame carries a measured `scale` and ring centre (`cx`, `cy`) in `src/lib/frames.ts`; UserAvatar positions the image from them. Why: ornaments make the rings off-centre, so centring the image leaves a gap around the photo.

- Curated public gamer avatars use stable `preset:` references resolved through `src/lib/player-avatars.ts`; user uploads and older private presets still use signed media URLs. Why: public artwork needs no signed link and existing profile pictures remain unchanged.
- MobileFeedGestures owns phone-only feed pulls/swipes; thresholds live in mobile-gestures.ts, tabs stay in URL state, interactive/scrollable children are excluded. Why: touch scrolling must not accidentally activate controls or navigate.
- MobileFeedGestures shows no visible text, only a spinner while pulling or refreshing (status text is screen-reader only). Why: the owner wants no refresh wording on the home screen.
- Buying stays in the market; the profile editor (`/profil-duzenle`, tabs in URL state `sekme`) only tries on owned items in a live preview and writes everything with one Kaydet. Why: one place charges, the editor cannot grant items.
- Every picture a player uploads for the avatar, cover, About background or album goes through `CropPick` (`image-cropper.tsx`, rules in `src/lib/crop.ts`). Why: pictures are cropped on the device to the shape the profile shows.
- Profile About sections live in `profile-about.tsx` in the owner's order: info, album (`profile_photos`, max 4 by trigger), supporters, relations (owner adds from own profile only), communities (`profile_communities`), games. Why: one order, one place.

- Home is the live-room strip (`HomeTop`) and one feed in `akis.tsx` with no tabs or game chips (URL `tab`/`game` still narrow it, with a clear link); posts, feed videos and live rooms share one card shape built from `feed-card.tsx` (`PostCard`, `RoomFeedCard`), full-bleed with `shadow-feed` on phones. Why: the owner wants one card format and one feed.
- Room games are the `ROOM_GAMES` list in `src/lib/game-rooms.ts` (logos in `src/assets/games/logo-*`, corners pre-rounded 10%%); games without a checked join format store optional free-text room info, and the `game_rooms` constraints must list the same games. Why: the database rejects a game or target the list does not know.
- Voice chat is one hook (`useVoice` in `room-voice.tsx`) with two backings: `useRoomVoice` (room page level) and `useCommunityVoice` (in `GroupView`); the panels only render it. Why: switching tabs must not hang up, and rooms and groups share one implementation.
- The profile top bar (`ProfileHeader` in AppShell) is fixed and transparent over the cover, solid after scrolling; `ProfileCall` shows only on other players' profiles and opens the chat with `ara=1`, which makes `AudioCall` ring once. Why: the owner wants no bar over the cover and calling only for others.
- Every place that prints a player's message or comment wraps it in `BubbleBox` with the author's `chat_bubble`; plain looks are passed as className. Why: worn bubbles must show everywhere.
