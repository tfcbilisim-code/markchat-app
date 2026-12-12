# src/components/mc

- SidebarMenu renders the reference-screenshot rows (icons under `src/assets/navigation/menu-*`) on every screen and adds the main sections only on desktop (`main` prop); SidebarProfile owns top gift/wallet controls and the full-bleed profile header. Why: mobile has the bottom bar, desktop does not.
- Each avatar frame carries a measured `scale` and ring centre (`cx`, `cy`) in `src/lib/frames.ts`; UserAvatar positions the image from them. Why: ornaments make the rings off-centre, so centring the image leaves a gap around the photo.
- The floating bubble (`FloatingBubble`, rules in `src/lib/bubble.ts`) is rendered by AppShell on every branch; it holds messages and the screen-recording controls, and its position and on/off switch are per device. Why: one device-specific shortcut for both.

- Curated public gamer avatars use stable `preset:` references resolved through `src/lib/player-avatars.ts`; user uploads and older private presets still use signed media URLs. Why: public artwork needs no signed link and existing profile pictures remain unchanged.
- MobileFeedGestures owns phone-only feed pulls/swipes; thresholds live in mobile-gestures.ts, tabs stay in URL state, interactive/scrollable children are excluded. Why: touch scrolling must not accidentally activate controls or navigate.
- MobileFeedGestures shows no visible text, only a spinner while pulling or refreshing (status text is screen-reader only). Why: the owner wants no refresh wording on the home screen.
- Buying stays in the market; `OwnedItems` in the profile editor only wears or removes what is owned. Why: one place charges, the editor cannot grant items.
