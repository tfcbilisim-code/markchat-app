<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- One-to-one chat routes (`/mesajlar/$userId`) render in a bare full-height AppShell branch, and chat bubbles use the `bubble` tokens. Why: chat is full screen and bubble colours stay themeable.
- Profile tabs are URL state (`tab` search param) and the profile AppShell header owns back/share/settings. Why: tabs stay linkable and the page body stays full-bleed.
- Profile routes render in a full-page AppShell without sidebars; SidebarProfile shares signed media and computed XP across desktop and mobile navigation. Why: profile entry stays consistent and opens an unobstructed page.
- SidebarMenu renders the reference-screenshot rows (icons under `src/assets/navigation/menu-*`) on every screen and adds the main sections only on desktop (`main` prop); SidebarProfile owns top gift/wallet controls and the full-bleed profile header. Why: mobile has the bottom bar, desktop does not.
- Activity mutations invalidate both XP and wallet queries through invalidateActivityRewards. Why: earned and spent jetons must be current without reloading.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate in `route.tsx`); `/` and `/auth` are public. Why: the session is in browser storage, so the server cannot check it.
- All database reads/writes go through `src/lib/data.ts` (browser client + RLS) as `queryOptions` and plain async functions; components never call the client directly. Why: one place for query keys and invalidation.
- Uploaded images are stored as paths in the private `media` bucket and shown through `useMediaUrl` (signed links); never store or build public URLs. Why: public buckets are blocked in this workspace.
- App-specific UI lives in `src/components/mc/`; the theme is a single flat-gray theme with tokens in `src/styles.css`. Why: keeps the orange look consistent.
- All user-facing copy is Turkish.
- XP is never stored: the `profile_xp` database function computes it from real activity, and `src/lib/levels.ts` turns it into a level. Why: profile rows are user-editable, so a stored XP could be faked.
- Avatar frames live in `src/lib/frames.ts` (CDN pointers in `src/assets/frames-v3/`, frame ids are reused so purchases stay valid) and are bought with jetons through `buy_frame`; the price list is duplicated in `frame_price` and must change in both. Jeton balance is computed (`jeton_balance`: welcome bonus + XP + rewards + grants + gifts received − gifts sent − frame, pet and decoration spending), never stored; claims, gifts and purchases are serialized through the profile row lock. Why: the database is the only place that can grant rewards, charge and check ownership safely.
- Fixed-price wearables (pets, profile decorations) share `ItemShop` in `src/components/mc/pet-shop.tsx`; each has a catalog in `src/lib/`, a `buy_*` function and a profile trigger checking ownership, and its price is duplicated in that function. Market previews sit on `MARKET_GRID` (`src/lib/market.ts`). Why: one shop behaviour, charges cannot be forged.
- Badges (blue tick, admin) are rows in `user_roles`, granted only in the database and rendered by `UserBadges`; never derive a badge from a username. Why: usernames are user-editable.
- Jeton gifts go only through `gift_jetons` (mutual followers, balance check); `giftProblem` in `src/lib/gifts.ts` mirrors the rules for the UI. Admin top-ups are rows in `jeton_grants`. Why: balances cannot be forged client-side.
- Community messages belong to a channel (`community_channels`); the database creates "genel" with each community and only the owner adds/removes channels; the selected channel is URL state (`kanal`). Why: Discord-like rooms stay linkable and owner-managed.

- The public index redirects client-side to the feed or sign-in; it never renders a landing page. Why: browser session determines the entry point without exposing protected content.

- Community membership controls message access through RLS; community owners manage the room and users manage their own memberships. Why: discovery does not expose private group messages.
- Live audio uses authenticated participant-only call signaling and browser WebRTC, with microphone tracks stopped on hangup/unmount. Why: audio stays peer-to-peer and cannot leave the microphone running after exit.
- Level gift opening stays blocked in both UI and database until complete reward configuration is available. Why: users must not consume an incomplete reward.
- Tournaments and events share the `events` table (`kind`) and the EventBoard component; capacity is enforced by a database trigger. Why: one implementation, no overbooking from the browser.
- Invite and coupon jetons are granted only by `claim_referral` / `redeem_coupon` and counted in `jeton_balance`; reward amounts live in the database rows/defaults, the invite code is carried across sign-in by `src/lib/invites.ts`. Why: rewards cannot be forged client-side.
- Signed-in pages build head() with `pageHead` from `src/lib/head.ts`. Why: consistent titles and share metadata.
- Mobile top bar (menu, search to `/kesfet`, market, notifications, players) and the labelled bottom bar with the centre compose button live in AppShell; the compose button (and a desktop sidebar button) opens the Composer in a dialog, the feed has no inline composer. Why: one shell owns navigation and posting on every signed-in page.
- Each avatar frame carries a measured `scale` and ring centre (`cx`, `cy`) in `src/lib/frames.ts`; UserAvatar positions the image from them. Why: ornaments make the rings off-centre, so centring the image leaves a gap around the photo.
- Account deletion goes through the `deleteMyAccount` server function (caller-verified, removes uploads, then the auth user; rows cascade); e-mail/password changes use the browser auth client via `src/lib/data.ts`. Why: only the server may delete an account.
- Notification preferences live in `notification_settings` and are applied by `useMessageAlerts` in AppShell; the support contact is set in `src/lib/support.ts`. Why: one place decides alerts and the support channel.
- Community permissions live in `community_roles` flags checked by the `community_can` database function (owner has all; only the owner edits roles and assignments); `src/lib/communities.ts` mirrors them for the UI. Channel locks (`locked`, `write_role_ids`) and sticker ownership are enforced in the `check_message_channel` trigger. Why: the browser must not decide who may manage or write.
- Theme and screen size are stored on `notification_settings` (`theme`, `ui_scale`), applied by `applyDisplay` (`src/lib/display.ts`) as `data-theme` and root font size, with a device copy for instant load; theme colours are token overrides in `src/styles.css`. Why: one switch restyles every screen through tokens.
- Profile editing is its own route (`/profil-duzenle`); `/ayarlar` holds only display, notifications, account, support and deletion. In-game names and IDs live in `game_accounts`, edited on `/oyunlarim`. Why: settings stay about the app, not the profile.
- The brand mark and logo are CDN images in `src/assets/brand/` (LogoMark, sign-in screen; the admin badge is an orange person icon); the favicon is `public/favicon.png` cut from the same logo. Why: one official logo everywhere.

- NFTs are rows in `nfts`, changed only through `create_nft` (fee recorded in `nft_mints`), `set_nft_price` and `buy_nft` (sale recorded in `nft_sales`); `jeton_balance` counts mints and sales, and `src/lib/nfts.ts` mirrors the rules and the fee for the UI. Why: ownership and jetons cannot be forged in the browser.
- Notifications are derived on read (`notificationsQuery`: follows, likes, comments, gifts, NFT sales); only `notification_settings.notifications_seen_at` is stored for the unseen badge. Why: no second copy of activity to keep in sync.
- A single post opens at `/gonderi/$postId` in a bare AppShell branch using `PostCard expanded`. Why: one post component for feed and full screen.
- Bot accounts are rows in `bot_accounts` (no client access); `profile_xp` and `leaderboard` exclude them, and the `profiles_follow_official` trigger makes each new profile follow the official account. Why: bots must not earn anyone XP/jetons.
- Admin moderation (`admin` role): blue tick via `admin_set_verified`, any post via the posts delete policy, ban/account deletion via `adminSetBan`/`adminDeleteAccount` (`src/lib/account.server.ts`); `src/lib/moderation.ts` mirrors the rules. Bans are `user_bans` rows plus an auth ban; every public table needs the restrictive "Banned accounts are blocked" policy (add it to new tables). Why: only the server may ban or delete, and a banned session must lose data access.
