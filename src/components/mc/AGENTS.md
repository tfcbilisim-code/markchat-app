# src/components/mc

- SidebarMenu renders the reference-screenshot rows (icons under `src/assets/navigation/menu-*`) on every screen and adds the main sections only on desktop (`main` prop); SidebarProfile owns top gift/wallet controls and the full-bleed profile header. Why: mobile has the bottom bar, desktop does not.
- Each avatar frame carries a measured `scale` and ring centre (`cx`, `cy`) in `src/lib/frames.ts`; UserAvatar positions the image from them. Why: ornaments make the rings off-centre, so centring the image leaves a gap around the photo.
- The floating message bubble (`FloatingBubble`, rules in `src/lib/bubble.ts`) is rendered by AppShell on every branch except one-to-one chat; its position and on/off switch are per device. Screen recording stays in the browser (`src/lib/recorder.ts`), nothing is uploaded. Why: device-specific shortcuts, no stored video.

- Curated public gamer avatars use stable `preset:` references resolved through `src/lib/player-avatars.ts`; user uploads and older private presets still use signed media URLs. Why: public artwork needs no signed link and existing profile pictures remain unchanged.
