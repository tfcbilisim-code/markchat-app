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
- Profile tabs are URL state (`tab`); the profile AppShell header owns back/share, settings on the own profile and `ProfileMenu` (three dots) on others. Why: linkable tabs, full-bleed body.
- Profile routes render in a full-page AppShell without sidebars. Why: an unobstructed page.
- Activity mutations invalidate both XP and wallet queries through invalidateActivityRewards. Why: earned and spent jetons must be current without reloading.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate in `route.tsx`); `/` and `/auth` are public. Why: the session is in browser storage, so the server cannot check it.
- All database reads/writes go through `src/lib/data.ts` (browser client + RLS) as `queryOptions` and plain async functions; components never call the client directly. Why: one place for query keys and invalidation.
- Uploaded images are stored as paths in the private `media` bucket and shown through `useMediaUrl` (signed links); never store or build public URLs. Why: public buckets are blocked in this workspace.
- App-specific UI lives in `src/components/mc/`; the theme is a single flat-gray theme with tokens in `src/styles.css`. Why: keeps the orange look consistent.
- Screens are written in Turkish; `LanguageProvider` (`src/lib/i18n.tsx`) translates the visible page in place from `locales.ts`/`translations.ts`, skipping `translate="no"` (player text); account language is `notification_settings.locale`. Why: all screens follow the language, content is never translated.
- XP is never stored: the `profile_xp` database function computes it from real activity, and `src/lib/levels.ts` turns it into a level. Why: profile rows are user-editable, so a stored XP could be faked.
- Avatar frames live in `src/lib/frames.ts` (ids are reused so purchases stay valid), bought through `buy_frame`; prices are duplicated in `frame_price`. Jeton balance is computed by `jeton_balance`, never stored; claims, gifts and purchases are serialized through the profile row lock. Why: only the database can grant, charge and check ownership safely.
- Fixed-price wearables (pets, profile decorations) share `ItemShop` in `src/components/mc/pet-shop.tsx`; each has a catalog in `src/lib/`, a `buy_*` function and a profile trigger checking ownership, and its price is duplicated in that function. Market previews sit on `MARKET_GRID` (`src/lib/market.ts`). Why: one shop behaviour, charges cannot be forged.
- Badges (verified tick in the `verified` token, admin) are rows in `user_roles`, granted only in the database and rendered by `UserBadges`; never derive a badge from a username. Why: usernames are user-editable.
- Jeton gifts go only through `gift_jetons` (mutual followers, balance check); `giftProblem` in `src/lib/gifts.ts` mirrors the rules for the UI. Admin top-ups are rows in `jeton_grants`. Why: balances cannot be forged client-side.
- Community messages belong to a channel (`community_channels`); the database creates "genel" with each community and only the owner adds/removes channels; the selected channel is URL state (`kanal`). Why: Discord-like rooms stay linkable and owner-managed.

- The public index only redirects client-side to the feed or sign-in. Why: the session lives in the browser.

- Communities are public and self-joined; groups (`communities.kind`) are member-only, owner-managed by RLS and render through `GroupView`. Why: groups are private chats.
- Live audio uses authenticated participant-only call signaling and browser WebRTC, with microphone tracks stopped on hangup/unmount. Why: audio stays peer-to-peer and cannot leave the microphone running after exit.
- Level gift opening stays blocked in both UI and database until complete reward configuration is available. Why: users must not consume an incomplete reward.
- Tournaments and events share the `events` table (`kind`) and the EventBoard component; capacity is enforced by a database trigger. Why: one implementation, no overbooking from the browser.
- Invite and coupon jetons are granted only by `claim_referral` / `redeem_coupon` and counted in `jeton_balance`; reward amounts live in the database rows/defaults, the invite code is carried across sign-in by `src/lib/invites.ts`. Why: rewards cannot be forged client-side.
- Signed-in pages build head() with `pageHead` from `src/lib/head.ts`. Why: consistent titles and share metadata.
- AppShell owns navigation and posting: mobile top/bottom bars, the desktop text top panel, and the centre/“Oluştur” button opening CreateMenu (Composer, recording, game rooms); the feed has no inline composer. Why: one shell on every signed-in page.
- Account deletion goes through the `deleteMyAccount` server function (caller-verified, removes uploads, then the auth user; rows cascade); e-mail/password changes use the browser auth client via `src/lib/data.ts`. Why: only the server may delete an account.
- Notification preferences live in `notification_settings` and are applied by `useMessageAlerts` in AppShell; the support contact is set in `src/lib/support.ts`. Why: one place decides alerts and the support channel.
- Community permissions are `community_roles` flags checked by `community_can` (owner has all), mirrored in `src/lib/communities.ts`; channel locks and sticker ownership are enforced in `check_message_channel`. Why: the browser must not decide who may manage or write.
- `applyDisplay` applies `notification_settings` theme/size as root attributes, font size and an only-light/dark meta scheme; device copy loads instantly, colours use `src/styles.css` tokens. Why: manual themes stay consistent without automatic browser recolouring.
- Profile editing is its own route (`/profil-duzenle`); `/ayarlar` holds only display, notifications, account, support and deletion. In-game names and IDs live in `game_accounts`, edited on `/oyunlarim`. Why: settings stay about the app, not the profile.
- The brand mark and logo are CDN images in `src/assets/brand/` (LogoMark, sign-in screen; the admin badge is an orange person icon); the favicon is `public/favicon.png` cut from the same logo. Why: one official logo everywhere.

- NFTs are rows in `nfts`, changed only through `create_nft` (fee recorded in `nft_mints`), `set_nft_price` and `buy_nft` (sale recorded in `nft_sales`); `jeton_balance` counts mints and sales, and `src/lib/nfts.ts` mirrors the rules and the fee for the UI. Why: ownership and jetons cannot be forged in the browser.
- Notifications are derived on read (`notificationsQuery`); only `notifications_seen_at` and `profile_alerts` (whose posts to notify) are stored. Why: no second copy of activity.
- A single post opens at `/gonderi/$postId` in a bare AppShell branch using `PostCard expanded`. Why: one post component.
- Bot accounts are rows in `bot_accounts` (no client access); `profile_xp` and `leaderboard` exclude them, and the `profiles_follow_official` trigger makes each new profile follow the official account. Why: bots must not earn anyone XP/jetons.
- Moderation rules live in `src/lib/moderation.ts`; ban/delete run only in `account.functions.ts`; a ban with `until` is temporary. Every public table needs the restrictive "Banned accounts are blocked" policy. Why: a banned session must lose data access.
- Blocks (`user_blocks`, `blocked_with`) are enforced by RLS and a trigger that cuts follows. Why: the browser cannot enforce a block.
- Profile editing offers photo uploads only; preserve old avatars. Why: removing choices must not erase photos.
- No floating bubble or settings switch. Why: owner removed it.
- Installable through `public/manifest.webmanifest` and icons only; no service worker. Why: home-screen install without stale caches.
- Username is the only name: sign-up metadata is re-validated by `handle_new_user`; UI never renders `display_name`. Why: one @handle.
- `UserBadges` also shows the worn market badge (`wornBadgesQuery`); DM photos are `messages.image_path` in the sender's folder. Why: badge everywhere, no foreign files.
