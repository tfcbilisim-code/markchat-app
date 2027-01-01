# Roadmap
- [x] Fix iPhone home-screen safe-area overlap in top/profile bars and side menu. Browser checked main header and side-menu spacing with simulated 54px safe area; physical iPhone/profile check not exercised.
- [x] Match iOS smoky glass menu, inset capsule and touch/drag reflections to the supplied video; preserve Android/desktop. Browser checked dragging, navigation, idle shrink and light theme; real iPhone optical appearance/FPS not measured.
- [x] Repair broken Notifications, Discover, Messages, Games and Communities page blocks; keep sweeping loading placeholders when content cannot load. Build passed, six guest-rule tests passed, browser checked guest entry and all four game tabs with Cloud requests blocked on desktop and phone; real signed-in server recovery not tested.
- [x] White guest-login alerts on Notifications and chats, white language list and confirmation windows, touch-origin ripple on controls; four rule tests and phone-size browser checks passed with simulated guest profile. Actual Android touch performance not checked.
- [x] Sohbetler screen in the reference layout (Mesajlar / Gruplar / Topluluklar tabs, new-chat row, quiet empty state), content-shaped loading placeholders for feed, profile and chat lists, main sections warmed up in the background; phone-size browser checks passed. Real-phone speed not measured.
- [x] Move bubble controls to an iconless Yüzen Baloncuk sidebar entry below the divider and above Settings; desktop/mobile navigation and Android-only controls checked, 17 native command tests passed, Android debug APK compiled. Physical activation/permission checks need the updated APK on a phone.
- [ ] Native Android floating bubble + real-chat panel implemented in the same APK; seven geometry checks and initial APK compilation passed. Final APK verification in progress; actual dragging, game overlay, shared sign-in and keyboard await phone testing. Game detection and capture are later stages.
- [x] Apply exact #232532 main background and #E75E43 accents, matching manifest/head colours, automatic-dark-mode protection and requested mobile zoom restrictions; manual themes, scrolling and selectable text sizes preserved. Nine tests and mobile browser checks passed; physical Android night filters and actual pinch-zoom overrides not tested.
- [x] Remove the floating bubble, its settings switch and all ready-made profile-photo choices; preserve photo uploads and existing avatars.
- [x] Phone gestures: pull-to-refresh, horizontal feed-tab swipes and supported-device touch feedback; two threshold tests and mobile browser checks passed. Real phone vibration not tested.
- [x] User-supplied Android APK: public download with official logo on sign-in and side panels, hidden in installed app windows; real Android installation not tested.
- [ ] Real Android app (own window, no browser bar) built by the GitHub "Android APK Derleyici" job from android-app/build.sh; waits on: first successful run on GitHub and a test on a real phone.
- [x] Broadcasting removed (Ortak Yayın, Canlı tab, + menu entry; old links redirect); screen recording now survives navigation, the bubble starts/stops it, desktop always-on-top control window, on-device video editor (trim, speed, filter, caption, mute).
- [x] Installable web app: manifest, home-screen icons and head tags (no offline mode); install on a real phone not exercised.
- [x] LIVE logo on the sidebar Ortak Yayın row; + menu (Yayın, Ekran Kaydı, Gönderi, Minecraft, Roblox, Among Us); game rooms sharing a Minecraft address, Among Us code or Roblox map link; home tabs Herkes / Takip / Keşfet (mixed) / Canlı. A real LAN tunnel stays blocked (see the Bedrock bridge item).
- [x] Rename live sharing to Ortak Yayın; Kick/Facebook players and external TikTok LIVE links added. Thirteen validation tests and mobile save/reload/player, home listing, removal and sidebar checks passed. Real live playback awaits an embeddable broadcast.
- [x] Replace LiveKit multistream with YouTube/Twitch embedded broadcasts, persisted owner-only listings and safe player links; six validation tests and desktop/mobile share, reload, watch, home and removal checks passed with a temporary listing removed afterwards. Actual external live playback awaits a real embeddable broadcast.
- [x] Require an external platform for broadcasting while retaining MarkChat visibility; 16 streaming tests pass and phone guidance checked. Real platform delivery still waits on the user's destinations and permissions.
- [x] Add AdSense publisher ownership verification to the site head without starting ad tracking
- [x] Add public ads.txt for the user's AdSense publisher account; verify the file and existing ownership meta tag in the running app without starting ad requests.
- [ ] Show AdSense in-feed ads (slot 6639943736, layout key -6t+ed+2i-1n-4w); waits on: Google site approval and advertising consent setup (Google-certified CMP where required). Do not load the ad script before consent setup.
- [x] Remove Lovable sign-in button; enable email signup with automatic confirmation and existing player profiles (43 tests passed; browser checked signup submission and missing-session safety; no real email account created)
- [x] Move frame purchases to a separate shop, use uploaded reference icons, and verify jeton spending and activity balance updates
- [x] Restyle sidebar from uploaded references with expanded real profile stats, XP, wallet and grouped colorful navigation
- [x] Verify uploaded frame sheet matches existing shop (all 15 already available) and make sidebar icons colorful
- [x] Add sidebar profile preview (cover, avatar, level) and full-page profile navigation on desktop and mobile
- [x] Accounts (Google + Lovable sign-in), profiles
- [x] Feed: posts with image, likes, comments
- [x] Teammate finder listings
- [x] Profiles + follow
- [x] Direct messages
- [x] Remove keyboard/headset hero photo from landing + sign-in
- [x] Profile backgrounds (upload), level system (XP from activity), avatar frames
- [x] Frames bought with jetons (jeton balance, frame shop) instead of level unlock
- [ ] Sell jeton packs for real money (postponed by the user; waits on: user asking to add it)

- [x] Explain management panel options and usage-based Cloud costs
- [ ] Diagnose all unresponsive buttons reported by the user (mobile signed-in navigation, profile edit and account menu passed; hosted build current; waits on: user opening latest preview and providing a screenshot if still unresponsive)
- [x] Add a secure daily 25-jeton reward in the frame shop and verify 24-hour claim limits, balance updates and frame spending
- [ ] Remote Minecraft Bedrock LAN bridge for iOS and Android; blocked by: separately developed native phone networking clients, compatible tunnel/relay hosting and real-device gameplay testing, unsupported by this web-only project
- [x] Remove pre-app landing screen and go directly to authenticated feed or sign-in
- [x] Replace side, top and bottom panel icons from the uploaded sheets
- [x] Replace frame artwork with the 20 uploaded frames while preserving purchases
- [x] Add selectable profile pets from the 25 uploaded sprites and verify persisted selection

- [x] Remove sidebar decoration shortcuts; put pets and frames in market, restore hamburger button and fix chat icon
- [x] Replace bottom profile link with communities: create, find, join and group messaging
- [x] Add direct-message backgrounds and stickers
- [x] Sell profile pets for jetons (100 jetons confirmed)
- [x] Add live audio calls; two test accounts connected and ended a call successfully
- [ ] Ensure live calls on restrictive/mobile networks; waits on: external TURN relay service

- [x] Redesign full profile: tall cover fading into gray, centered avatar/name, level-colored progress bar
- [x] Replace sidebar XP link with gift boxes and pause opening in UI/database
- [ ] Enable complete level gifts (25 jetons + frame); waits on: user-provided reward frame

- [x] Match sidebar to latest references: full-width profile header, top gift/wallet controls, flat menu rows and settings footer (existing features only)

- [x] Sidebar rows with exact reference icons and working pages (stats, tournaments, collection, events, leaderboard, games, invite 100+100 jetons, coupons); verify in browser
- [ ] Add real coupon codes; waits on: codes and jeton amounts from the user
- [ ] Facebook/Instagram follow rows in sidebar; waits on: the user's page links
- [x] Mobile top/bottom bars per reference (menu, search, line icons; label-less tabs with centre +) and blue-gray theme rgb(35,37,49)
- [x] Notification bell in top bar + notifications page
- [x] Sharper sidebar icons, no placeholder profile icon, full-screen chat with white bubbles, reference profile layout
- [x] Single search bar on phones; blue tick + MarkChat Admin badge and 10,000 jetons for the markchat account
- [x] Smaller profile avatar, jeton gifts between mutual followers, best friend on profiles
- [x] Communities with logo, banner and owner-managed channels
- [x] Market tabs (pets, frames, decorations) without icons, 20 new frames, 20 decorations at 80 jetons, squared backdrop, names
- [ ] Voice channels in communities (not requested explicitly; waits on: user asking for them)
- [ ] Destek hattı e-postası: kullanıcıdan adres bekleniyor (şimdilik resmi MarkChat hesabına yönlendiriyor; `src/lib/support.ts`).
- [ ] Şifre değiştirme gerçek bir hesapla denenmedi (deneme oturumu şifre değişikliğine izin vermiyor).
- [x] Chats split into Arkadaşlar / Gruplar / Topluluk sohbetleri; editable communities with roles, permissions, channel locks, channel backgrounds and custom stickers
- [x] Settings without profile editing; theme (main, white, black) and screen size; official logo on sign-in and admin badge
- [x] Best friend card on profiles, in-game names and IDs, posting from the + button
- [x] Minecraft frames (300), pets and decorations in the market and a home preview of one of each
- [x] Home screen Minecraft backdrop image with fade; frame preview without the user's avatar
- [x] Full-screen post view
- [x] NFT creation (1000 jetons) and jeton marketplace
- [x] New sidebar icons, labelled bottom bar
- [x] MarkChat Admin badge: orange person icon instead of the logo
- [x] 180 bot player accounts (names, bios, games, 89 with photos) following MarkChat, each other and random players; every new account auto-follows MarkChat; bot follows give no XP/jetons and bots stay off the leaderboard (verified: 208 followers on the MarkChat profile, XP unchanged)
- [x] Admin powers for the MarkChat account: give/remove blue tick, ban/unban, delete any post, delete accounts (browser-checked on a throwaway account)
- [x] 616 bot posts: every bot has one game photo post and 2-3 text posts, spread over the last three weeks
- [x] Profile layout per reference, three-dot profile menu (block, post alerts), settings only on own profile (block rules checked with two throwaway accounts)
- [x] 800 more gmail bot accounts (980 total) with profile photos following each other; 621 photos, some reused
- [x] 621 ready-made profile photos selectable on the profile setup/edit screen

- [x] Profile: About tab on the profile background, slimmer stats bar; 5 free ring frames in the market
- [x] In-app floating message bubble (draggable, can be hidden in settings) and screen recording page (desktop browsers)
- [x] More games in the game lists
- [ ] Floating bubble over other apps / the phone home screen: native Android service added; awaits a real-phone test. Not available on the website or iPhone.
- [x] Multi-stream page with authenticated caller-only LiveKit rooms, private credentials, provider destination validation, camera preparation and stop controls; real LiveKit connection/camera/room cleanup checked
- [x] External RTMP delivery verification retired: user chose embedded YouTube/Twitch broadcasts instead.

- [x] Recommend five simple vector-style human gamer avatars on profile completion/edit; preserve existing profile photos. Headset/masked/hoodie style chosen by user; all five loaded on mobile
- [x] Make the five free market frames easy to find and verify their placement and free claim button on mobile

- [x] Add six selectable gaming profile covers and independently saved About backgrounds; mobile selection, persistence after reload, separate profile rendering and independent removal checked with a temporary account; custom uploads not exercised

- [x] TikTok destination, sidebar "Canlı kayıt" group with uploaded icons, on-stream text (font, colour, background), live streams on the home screen with a watch page (phone check with a temporary account: MarkChat-only stream started, appeared on the home screen, was watched with live text change, ended; real platform delivery not exercised)
- [x] Removed the refresh button from the home feed (pull-to-refresh stays)
- [x] Orange button/highlight colour set to #E75D43 in all themes
- [x] Orange verified tick, video posts with reels-style viewer in Keşfet, Minecraft gamertag rooms, rooms on profiles, owned items in the profile editor, no refresh wording on home

## Big update (owner list, 13 Dec)
- [ ] 1. Sign-in: remove Google, guest entry button, 5 ready profiles + backgrounds only at sign-up, splash animation, 3D APK icon on the download card
- [ ] 2. Side panel: 12 uploaded 3D icons, Engellenenler page, remove screen recording everywhere
- [ ] 3. + menu per reference (Oyunlar, Editör, Gönderi, Turnuva, Eşleşme; Minecraft/Among Us/Roblox; Roblox asks for https://www.roblox.com/share link)
- [ ] 4. Home per reference: search, new-year banner, player rings, greeting + quick share buttons, green multiplayer-worlds area, posts below
- [ ] 5. Posts: heart like icon; Minecraft world/mod shares shown as posts with download
- [ ] 6. Profile per reference: 4-column stats box, online state, supporters (jeton senders) under the bio, relationship labels set from own About, device list, decoration at avatar corner
- [ ] 7. 3D verified tick image; level badge per level tier
- [ ] 8. Market: Çerçeveler / Rozetler / Sohbet balonları / Profil dekorasyonları; pets removed; uploaded Christmas frames, badges, bubbles and 2027 decorations
- [ ] 9. Communities: Sohbet + Olaylar instead of Kanallar; chat backgrounds (photos too) visible to all members; worn chat bubbles visible in DMs, groups and communities
- [ ] 10. Team search: free player count (typing 4 must stay 4)

- [x] Oyunlar sekmesi (alt menüde Akış'ın sağında): oyun kartları (logo + blurlu logo arka planı), "Tümü" kartı (arka planda en popüler oda), oyuna özel liderlik tablosu (oda popülerliği), o oyun etiketiyle gönderi atanlar, oyuna özel genel sohbet.
- [ ] Oyun listelerinde yalnızca sahibin verdiği 13 oyun kalsın; jeton logosu ve market gönderilen görsellerdeki gibi olsun; 2027 profil dekorasyonu düzeltilsin.
- [ ] Profilde yakınlar/destekçiler şeridinde çerçeveler kesilmesin; oyun odasında "Oyuna katıl" tuşu oyunu açsın.

- [ ] Topluluk sayfası görseldeki düzende (banner, kurucu, Katıldın, sekmeler: Gönderiler, Canlı, Sohbet, Üyeler), kanallar kalksın, Sohbet tam ekran açılsın; topluluğa özel gönderi paylaşımı (sahibi onayladı). Yapılan: sohbet artık tüm kanalların mesajlarını tek listede okuyor. Kalan: sayfa düzeni, tam ekran sohbet, gönderiler.
- [ ] Tüm mesajlara ifade ekleme: veritabanı, kurallar ve `MessageReactions` bileşeni hazır; özel mesaj, topluluk, oda ve oyun sohbeti ekranlarına bağlanması kaldı.
- [ ] Oyun odasında açık kalma süresi (00:00,00): `roomClock` kuralı ve testi hazır; oda ekranında gösterilmesi kaldı.
- [ ] Akış videolarında paylaşan kişi ve açıklamanın bir kısmı görünsün (başlanmadı).

## Interface languages and opening video
- [x] Replace opening video with supplied static picture, remove skip, and retain automatic/failure entry safeguards.
- [x] Language selection on sign-in and in the side menu; account preference saved.
- [x] Language switching checked in the browser on the sign-in screen.

## Latest opening and design
- [x] Static supplied opening picture without skip; reference welcome screen, login/signup dialogs, soft button corners and #232532 theme. Phone/desktop browser checks and 96 tests passed; actual guest sign-in and Cloudflare deployment not exercised.

- [x] Home: remove the section marked in the owner screenshot, full-bleed shadowed feed cards (posts, live rooms, videos all in the home feed), Google sign-in on the sign-in screen.

## Owner list, 21 Dec
- [x] Room open-time clock only inside the room; smaller side menu with the new icon sheet and a live-room row; poster asked before a room opens
- [x] Posts: several photos, poll, article (database rules checked; publishing from a real account not exercised in the browser)
- [x] Desktop top panel with the bottom-bar sections as text; Google sign-in removed (button and backend)
- [x] Profile: supporters and relations as stacked grids, album 2x2
- [x] Languages: Russian, Portuguese, Brazilian Portuguese, English, Indonesian for menus, sign-in, chats, groups, rooms, profile headings and settings
- [x] Translate the remaining long help texts and less-used screens into the five new languages (done with the full on-demand catalogs)
- [x] Groups private and WhatsApp-like with group voice chat; only communities public (database rules checked; a real two-phone group call not exercised)
- [x] Opening picture fades out smoothly; sign-in screen per the new reference (mushroom logo, also app icon)
- [x] Temporary ban (TEMP picture) and permanent ban (LOCKED picture); markchat admin can do both (rule tests pass; not exercised on a real account)

- [x] Ban from the Cloudflare-hosted site (mark-chat.live): ban/unban moved to a database function; database rules exercised, real ban on the live site not exercised
- [x] Translate the screens that stay Turkish after switching language (about 1,150 strings per language, loaded on demand; 22 pages checked in Russian)
- [ ] Account deletion (own and admin) fails on mark-chat.live: Cloudflare has no server key; waits on: user choosing how to handle it
