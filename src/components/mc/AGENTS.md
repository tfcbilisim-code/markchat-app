# src/components/mc

- SidebarMenu renders the reference-screenshot rows (icons under `src/assets/navigation/menu-*`) on every screen and adds the main sections only on desktop (`main` prop); SidebarProfile owns top gift/wallet controls and the full-bleed profile header. Why: mobile has the bottom bar, desktop does not.
- Each avatar frame carries a measured `scale` and ring centre (`cx`, `cy`) in `src/lib/frames.ts`; UserAvatar positions the image from them. Why: ornaments make the rings off-centre, so centring the image leaves a gap around the photo.
