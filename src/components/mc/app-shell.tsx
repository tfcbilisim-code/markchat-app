import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Bell, Gamepad2, Home, Menu, MessageCircle, Plus, Radio, Search, Settings, Share2, Store, Users } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { getDevicePlatform } from "@/lib/app-install";
import { displaySettingsQuery, notificationsQuery, notificationsSeenQuery, touchPresence, unreadCountQuery } from "@/lib/data";
import { onComposeRequest, type ComposeMode } from "@/lib/compose";
import { PRESENCE_BEAT_MS } from "@/lib/presence";
import { unseenCount } from "@/lib/notifications";
import { applyDisplay } from "@/lib/display";
import { hapticTap } from "@/lib/mobile-gestures";
import { cn } from "@/lib/utils";

import { Composer } from "./composer";
import { ApkDownload } from "./apk-download";
import { CreateMenu } from "./create-menu";
import { AccountLanguage } from "./language-picker";
import { ProfileCall, ProfileMenu } from "./profile-menu";
import { Logo } from "./logo";
import { TrendingGames } from "./trending";
import { useMe } from "./use-me";
import { useMessageAlerts } from "./use-message-alerts";
import { useWarmTabs } from "./use-warm-tabs";
import { UserAvatar } from "./user-avatar";
import { SidebarProfile } from "./sidebar-profile";
import { SidebarMenu } from "./sidebar-menu";
import { useReferralClaim } from "./use-referral-claim";
import { GuestLoginAlert } from "./guest-login-alert";
import { exitGuestMode, needsGuestLogin } from "@/lib/guest-access";
import { FriendsPanel } from "./friends-panel";

/** The profile's top bar: it lies over the cover with no bar behind it, and turns solid once the page is scrolled. */
function ProfileHeader({ username, isOwn, onShare }: { username: string; isOwn: boolean; onShare: () => void }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const check = () => setSolid(window.scrollY > 140);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  const ICON = "size-11 [&_svg]:size-6";
  return (
    <header data-testid="profile-header" data-solid={solid} className={cn("app-safe-top fixed inset-x-0 top-0 z-40 transition-colors", solid ? "bg-background shadow-tile" : "bg-linear-to-b from-black/45 to-transparent text-white")}>
      <div className="mx-auto grid h-14 max-w-3xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-2">
        <Button asChild variant="ghost" size="icon" className={ICON}>
          <Link to="/akis" search={{ tab: "all", game: "" }} aria-label="Akışa dön"><ArrowLeft /></Link>
        </Button>
        <span className="truncate text-lg font-bold">{username}</span>
        <span className="flex justify-end">
          {/* Calling is for other players; nobody calls their own profile. */}
          {isOwn ? null : <ProfileCall username={username} className={ICON} />}
          <Button variant="ghost" size="icon" aria-label="Profili paylaş" className={ICON} onClick={onShare}><Share2 /></Button>
          {/* Settings belong to the owner; other profiles get the three-dot menu. */}
          {isOwn ? (
            <Button asChild variant="ghost" size="icon" className={ICON}><Link to="/ayarlar" aria-label="Ayarlar"><Settings /></Link></Button>
          ) : (
            <ProfileMenu username={username} />
          )}
        </span>
      </div>
    </header>
  );
}

const TAB = "relative flex h-[4.25rem] flex-col items-center justify-center gap-1 text-muted-foreground";
const TOP_LINK = "rounded-lg px-4 py-2 text-[15px] font-bold text-muted-foreground hover:text-foreground";
const TAB_LABEL = "text-[11px] font-semibold leading-none";
const TAB_ACTIVE = { className: "text-primary" };

function UnreadBadge({ count, label = "Okunmamış mesaj: " }: { count: number; label?: string }) {
  if (count === 0) return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4.5 text-primary-foreground shadow-glow">
      <span className="sr-only">{label}</span>
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.resolvedLocation?.pathname ?? state.location.pathname });
  const [panelOpen, setPanelOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  useEffect(() => { setFriendsOpen(false); }, [pathname]);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset["platform"] = getDevicePlatform();
    // Liquid glass nav only appears once the site is added to the home screen, not in Safari.
    const mode = window.matchMedia("(display-mode: standalone)");
    const update = () => {
      root.dataset["standalone"] = String(mode.matches || Reflect.get(navigator, "standalone") === true);
    };
    update();
    mode.addEventListener("change", update);
    return () => mode.removeEventListener("change", update);
  }, []);

  const activeNavIndex = pathname.startsWith("/akis")
    ? 0
    : pathname.startsWith("/oyunlar") || pathname.startsWith("/oyun-odalari") || pathname.startsWith("/oda/")
      ? 1
      : pathname.startsWith("/topluluk")
        ? 3
        : pathname.startsWith("/mesajlar")
          ? 4
          : -1;

  const [dragging, setDragging] = useState(false);
  const [navPressed, setNavPressed] = useState(false);
  const [navExpanded, setNavExpanded] = useState(false);
  const prevNavIndexRef = useRef(activeNavIndex);
  const navTrackRef = useRef<HTMLDivElement>(null);
  const liquidPillRef = useRef<HTMLSpanElement>(null);
  const suppressClickRef = useRef(false);
  const idleTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const pillXRef = useRef(activeNavIndex >= 0 ? activeNavIndex * 100 : 0);
  const lastMoveRef = useRef({ x: 0, t: 0 });
  const dragRef = useRef({ active: false, pointerId: -1, startX: 0, moved: false, targetIndex: -1 });

  function applyPillTransform(xPct: number, scaleX = 1, scaleY = 1) {
    const el = liquidPillRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${xPct}%, 0, 0) scale(${scaleX}, ${scaleY})`;
  }

  function scheduleNavShrink(delayMs = 1800) {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (!dragRef.current.active) setNavExpanded(false);
    }, delayMs);
  }

  function wakeNav() {
    setNavExpanded(true);
    scheduleNavShrink(1800);
  }

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (dragging || activeNavIndex < 0) return;
    const prev = prevNavIndexRef.current;
    prevNavIndexRef.current = activeNavIndex;

    const targetX = activeNavIndex * 100;
    const pill = liquidPillRef.current;
    if (!pill) {
      pillXRef.current = targetX;
      return;
    }

    if (prev < 0 || prev === activeNavIndex) {
      pill.dataset["moving"] = "false";
      pillXRef.current = targetX;
      applyPillTransform(targetX, 1, 1);
      return;
    }

    const distance = Math.abs(activeNavIndex - prev);
    const stretch = Math.min(1 + distance * 0.08, 1.24);
    pill.dataset["moving"] = "true";
    pillXRef.current = targetX;
    applyPillTransform(targetX, stretch, 1.08);
    wakeNav();

    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      const el = liquidPillRef.current;
      if (!el || dragRef.current.active) return;
      el.dataset["moving"] = "false";
      applyPillTransform(targetX, 1, 1);
    }, 180);
  }, [activeNavIndex, dragging]);

  function openNavIndex(index: number) {
    if (index === 0) {
      void navigate({ to: "/akis", search: { tab: "all", game: "" } });
    } else if (index === 1) {
      void navigate({ to: "/oyunlar", search: { oyun: "tumu", sekme: "odalar" } });
    } else if (index === 2) {
      setCreating(true);
    } else if (index === 3) {
      void navigate({ to: "/topluluk" });
    } else if (index === 4) {
      void navigate({ to: "/mesajlar" });
    }
  }

  function navIndexFromClientX(clientX: number) {
    const rect = navTrackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return -1;
    const ratio = Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width));
    return Math.floor(ratio * 5);
  }

  function updateGlassLight(clientX: number, clientY: number) {
    const track = navTrackRef.current;
    const nav = track?.parentElement;
    const rect = track?.getBoundingClientRect();
    if (!nav || !rect || rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0, Math.min(100, (clientX - rect.left) / rect.width * 100));
    const y = Math.max(0, Math.min(100, (clientY - rect.top) / rect.height * 100));
    nav.style.setProperty("--glass-mx", `${x}%`);
    nav.style.setProperty("--glass-my", `${y}%`);
  }

  function handleNavPointerDown(event: PointerEvent<HTMLDivElement>) {
    const root = document.documentElement;
    if (root.dataset["platform"] !== "ios" || root.dataset["standalone"] !== "true") return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    updateGlassLight(event.clientX, event.clientY);
    setNavPressed(true);
    setNavExpanded(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    lastMoveRef.current = { x: event.clientX, t: performance.now() };
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      moved: false,
      targetIndex: navIndexFromClientX(event.clientX),
    };
  }

  function handleNavPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const rect = navTrackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;

    if (!drag.moved && Math.abs(event.clientX - drag.startX) > 6) {
      drag.moved = true;
      setDragging(true);
      if (liquidPillRef.current) {
        liquidPillRef.current.dataset["dragging"] = "true";
        liquidPillRef.current.dataset["moving"] = "true";
        liquidPillRef.current.dataset["visible"] = "true";
      }
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore browsers that reject pointer capture for synthetic events.
      }
    }

    if (!drag.moved) {
      updateGlassLight(event.clientX, event.clientY);
      return;
    }

    const now = performance.now();
    const dt = Math.max(8, now - lastMoveRef.current.t);
    const velocity = Math.abs(event.clientX - lastMoveRef.current.x) / dt;
    lastMoveRef.current = { x: event.clientX, t: now };

    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const xPct = Math.max(0, Math.min(400, ratio * 500 - 50));
    const nextIndex = Math.max(0, Math.min(4, Math.floor(Math.min(ratio, 0.9999) * 5)));
    if (nextIndex !== drag.targetIndex) {
      drag.targetIndex = nextIndex;
      hapticTap();
    }

    const stretchX = 1.08 + Math.min(velocity * 0.22, 0.16);
    const stretchY = 1.12;
    pillXRef.current = xPct;

    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      updateGlassLight(event.clientX, event.clientY);
      applyPillTransform(xPct, stretchX, stretchY);
    });
  }

  function finishNavDrag(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const { moved, targetIndex } = drag;
    dragRef.current = { active: false, pointerId: -1, startX: 0, moved: false, targetIndex: -1 };
    setDragging(false);
    setNavPressed(false);
    scheduleNavShrink(1800);

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (liquidPillRef.current) {
      liquidPillRef.current.dataset["dragging"] = "false";
      liquidPillRef.current.dataset["moving"] = "false";
    }

    if (!moved) return;
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 150);

    if (!cancelled && targetIndex >= 0) {
      prevNavIndexRef.current = targetIndex;
      pillXRef.current = targetIndex * 100;
      applyPillTransform(targetIndex * 100, 1, 1);
      openNavIndex(targetIndex);
    } else if (activeNavIndex >= 0) {
      pillXRef.current = activeNavIndex * 100;
      applyPillTransform(activeNavIndex * 100, 1, 1);
    }
  }

  function handleNavClickCapture(event: MouseEvent<HTMLElement>) {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
  }

  useReferralClaim(!me.is_guest);
  useMessageAlerts(me.id);
  useWarmTabs(me.id);
  const { data: unread = 0 } = useQuery(unreadCountQuery(me.id));

  const { data: notifications } = useQuery(notificationsQuery(me.id));
  const { data: seenAt } = useQuery(notificationsSeenQuery(me.id));
  const alerts = notifications && seenAt !== undefined ? unseenCount(notifications, seenAt) : 0;

  const [composing, setComposing] = useState(false);
  const [composeMode, setComposeMode] = useState<ComposeMode>("post");
  // Home buttons ask for the composer through the compose bus.
  useEffect(() => onComposeRequest((mode) => { setComposeMode(mode); setComposing(true); }), []);

  // While the app is open the player counts as online; guests are never listed.
  useEffect(() => {
    if (me.is_guest) return;
    const beat = () => { if (document.visibilityState === "visible") void touchPresence(me.id).catch(() => undefined); };
    beat();
    const timer = window.setInterval(beat, PRESENCE_BEAT_MS);
    document.addEventListener("visibilitychange", beat);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", beat); };
  }, [me.id, me.is_guest]);
  const [creating, setCreating] = useState(false);
  const { data: display } = useQuery(displaySettingsQuery(me.id));
  useEffect(() => {
    if (display) applyDisplay(display);
  }, [display]);

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setSearchOpen(false);
    void navigate({ to: "/kesfet", search: { q: search.trim() } });
  }

  async function handleSignOut() {
    exitGuestMode();
    await queryClient.cancelQueries();
    queryClient.clear();
    if (!me.is_guest) await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  /** Shares the open profile, or copies its link where sharing is unavailable. */
  async function handleShare() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: "MarkChat profili", url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Profil bağlantısı kopyalandı");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Bağlantı paylaşılamadı");
    }
  }

  // A one-to-one chat fills the whole screen: no bars, no side panels.
  if (me.is_guest && needsGuestLogin(pathname)) {
    return <GuestLoginAlert key={pathname} onLogin={handleSignOut} />;
  }

  if (pathname.startsWith("/baloncuk")) {
    return <div className="h-dvh overflow-hidden bg-transparent text-foreground">{children}</div>;
  }

  if (/^\/mesajlar\/[^/]+/.test(pathname)) {
    return <div className="h-dvh bg-background">{children}</div>;
  }

  // A game room fills the screen like a chat: poster, tabs, messages.
  if (pathname.startsWith("/oda/")) {
    return <div className="h-dvh bg-background">{children}</div>;
  }

  // A community is its own full page; its chat tab fills the screen.
  if (pathname.startsWith("/topluluklar/")) {
    return <div className="min-h-dvh bg-background">{children}</div>;
  }

  // The swipe video viewer fills the screen.
  if (pathname.startsWith("/videolar")) {
    return <div className="h-dvh bg-black">{children}</div>;
  }

  // A single post opens full screen with its own header.
  if (pathname.startsWith("/gonderi/")) {
    return <div className="min-h-dvh bg-background">{children}</div>;
  }

  if (pathname.startsWith("/u/")) {
    const username = decodeURIComponent(pathname.split("/")[2] ?? "");
    const isOwn = !me.is_guest && username === me.username;
    return (
      <div className="min-h-screen ambient-bg">
        <ProfileHeader username={username} isOwn={isOwn} onShare={() => void handleShare()} />
        <main key={pathname} className="mc-page-enter">{children}</main>
      </div>
    );
  }

  return (
    <Sheet open={friendsOpen} onOpenChange={setFriendsOpen}>
    <div data-testid="app-screen" data-friends-open={friendsOpen} className="friends-push-screen min-h-screen ambient-bg">
      {/* Mobile top bar */}
      <header className="app-safe-top sticky top-0 z-40 bg-background shadow-tile lg:hidden">
        <div className="grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 px-2" data-testid="mobile-top-panel">
          <div className="flex items-center">
            <Sheet open={panelOpen} onOpenChange={setPanelOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Yan paneli aç" className="size-9 [&_svg]:size-7"><Menu className="size-7 text-foreground" strokeWidth={2.5} /></Button>
              </SheetTrigger>
              <SheetContent side="left" aria-describedby={undefined} className="app-safe-top flex w-[min(19rem,74vw)] max-w-none flex-col gap-0 overflow-y-auto border-0 bg-sidebar p-0 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-none">
                <SheetTitle className="sr-only">MarkChat menüsü</SheetTitle>
                <SidebarProfile onOpen={() => setPanelOpen(false)} onSignIn={() => { setPanelOpen(false); void handleSignOut(); }} />
                <ApkDownload />
                <SidebarMenu onOpen={() => setPanelOpen(false)} onSignOut={() => { setPanelOpen(false); void handleSignOut(); }} />
              </SheetContent>
            </Sheet>
          </div>
          <Link to="/akis" search={{ tab: "all", game: "" }} aria-label="MarkChat akış" className="min-w-0">
            <Logo />
          </Link>
          <div className="flex items-center">
            <Button asChild variant="ghost" size="icon" className="size-9 [&_svg]:size-6.5"><Link to="/magaza" aria-label="Market"><Store className="text-foreground" strokeWidth={2} /></Link></Button>
            <Button asChild variant="ghost" size="icon" className="size-9 [&_svg]:size-6.5">
              <Link to="/bildirimler" aria-label="Bildirimler"><span className="relative"><Bell className="text-foreground" strokeWidth={2} /><UnreadBadge count={alerts} label="Yeni bildirim: " /></span></Link>
            </Button>
            <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Arkadaş bul" className="size-9 [&_svg]:size-6.5"><Users className="text-foreground" strokeWidth={2} /></Button></SheetTrigger>
            <Button variant="ghost" size="icon" aria-label="Arama" aria-expanded={searchOpen} aria-controls="top-panel-search" className="size-9 [&_svg]:size-6.5" onClick={() => setSearchOpen((open) => !open)}><Search className="text-foreground" strokeWidth={2} /></Button>
          </div>
        </div>
        {searchOpen ? (
          <form id="top-panel-search" role="search" onSubmit={handleSearch} className="flex items-center gap-2 border-t border-border px-4 py-3">
            <input autoFocus type="search" name="q" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Arama" aria-label="Oyuncu ara" enterKeyHint="search" className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-hidden focus:border-primary" />
            <Button type="submit" size="sm">Ara</Button>
          </form>
        ) : null}
      </header>

      {/* Desktop top panel: the phone's bottom-bar sections, as plain text. */}
      <header className="sticky top-0 z-40 hidden bg-background shadow-tile lg:block">
        <nav aria-label="Üst menü" className="mx-auto flex h-14 w-full max-w-7xl items-center gap-1 px-6">
          <Link to="/akis" search={{ tab: "all", game: "" }} aria-label="MarkChat akış" className="mr-6"><Logo /></Link>
          <Link to="/akis" search={{ tab: "all", game: "" }} className={TOP_LINK} activeProps={TAB_ACTIVE}>Akış</Link>
          <Link to="/oyunlar" search={{ oyun: "tumu", sekme: "odalar" }} className={TOP_LINK} activeProps={TAB_ACTIVE}>Oyunlar</Link>
          <button type="button" className={TOP_LINK} onClick={() => setCreating(true)}>Oluştur</button>
          <Link to="/topluluk" className={TOP_LINK} activeProps={TAB_ACTIVE}>Topluluk</Link>
          <Link to="/mesajlar" className={TOP_LINK} activeProps={TAB_ACTIVE}><span className="relative">Mesajlar<UnreadBadge count={unread} /></span></Link>
        </nav>
      </header>

      <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6 lg:px-6 xl:grid-cols-[15rem_minmax(0,1fr)_17rem]">
        {/* Desktop sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] flex-col overflow-y-auto bg-sidebar py-4 lg:flex">
          <SidebarProfile onSignIn={() => void handleSignOut()} />
          <ApkDownload />
          <SidebarMenu main alerts={alerts} onSignOut={() => void handleSignOut()} />
        </aside>

        <main key={pathname} className="mc-page-enter min-w-0 px-4 pb-28 pt-5 lg:px-0 lg:pb-10 lg:pt-6">
          {me.is_guest ? (
            <div role="status" className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-primary/50 bg-primary/10 px-4 py-3 text-sm">
              <span className="min-w-0">
                <span className="block font-bold text-primary">Misafir olarak geziyorsun</span>
                <span className="block text-muted-foreground">Paylaşmak, mesajlaşmak ve takip etmek için hesap oluştur.</span>
              </span>
              <Button size="sm" className="rounded-full font-bold" onClick={() => void handleSignOut()}>Hesap oluştur</Button>
            </div>
          ) : !me.onboarded ? (
            <Link
              to="/profil-duzenle"
              className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-primary/50 bg-primary/10 px-4 py-3 text-sm hover:bg-primary/15"
            >
              <span className="min-w-0">
                <span className="block font-bold text-primary">Profilini tamamla</span>
                <span className="block text-muted-foreground">Kullanıcı adını ve oynadığın oyunları seç.</span>
              </span>
              <span className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">
                Başla
              </span>
            </Link>
          ) : null}
          {children}
        </main>

        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] space-y-4 overflow-y-auto py-6 xl:block">
          <TrendingGames />
          <section className="panel p-5 text-sm">
            <h2 className="text-base font-bold">MarkChat'e hoş geldin</h2>
            <p className="mt-2 text-muted-foreground">
              Burada gördüğün herkes gerçek bir oyuncu. Arkadaşlarını davet et, topluluğu birlikte büyütün.
            </p>
          </section>
        </aside>
      </div>

      {me.is_guest ? null : <AccountLanguage userId={me.id} />}
      {/* The + button opens the create menu; posts are written from it, not on the feed. */}
      <CreateMenu open={creating} onOpenChange={setCreating} onPost={() => { setComposeMode("post"); setComposing(true); }} onVideo={() => { setComposeMode("video"); setComposing(true); }} />
      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent aria-describedby={undefined} className="max-h-[90dvh] overflow-y-auto p-4 pt-10 sm:max-w-xl">
          <DialogTitle className="sr-only">{composeMode === "minecraft" ? "Minecraft dünyası veya modu paylaş" : composeMode === "video" ? "Akış videosu paylaş" : "Gönderi paylaş"}</DialogTitle>
          <Composer key={composeMode} mode={composeMode} onDone={() => setComposing(false)} />
        </DialogContent>
      </Dialog>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Alt menü"
        data-bottom-nav
        data-dragging={dragging}
        data-pressed={navPressed}
        data-expanded={navExpanded || navPressed || dragging}
        onClickCapture={handleNavClickCapture}
        onClick={() => { wakeNav(); hapticTap(); }}
        className="fixed inset-x-0 bottom-0 z-40 bg-background pb-[env(safe-area-inset-bottom)] shadow-nav lg:hidden"
      >
        <div
          ref={navTrackRef}
          className="relative"
          onDragStart={(event) => event.preventDefault()}
          onPointerDown={handleNavPointerDown}
          onPointerMove={handleNavPointerMove}
          onPointerUp={(event) => finishNavDrag(event, false)}
          onPointerCancel={(event) => finishNavDrag(event, true)}
        >
          <span
            ref={liquidPillRef}
            aria-hidden="true"
            data-liquid-pill
            data-visible={activeNavIndex >= 0 || dragging}
            data-moving="false"
            data-dragging={dragging}
            className="pointer-events-none absolute inset-y-0 left-0 z-0 hidden w-1/5"
            style={{
              transform: `translate3d(${pillXRef.current}%, 0, 0) scale(1, 1)`,
            }}
          />
          <div className="relative z-10 grid grid-cols-5 items-center">
            <Link to="/akis" search={{ tab: "all", game: "" }} className={TAB} activeProps={TAB_ACTIVE}><Home className="size-6" aria-hidden="true" /><span className={TAB_LABEL}>Akış</span></Link>
            <Link to="/oyunlar" search={{ oyun: "tumu", sekme: "odalar" }} className={TAB} activeProps={TAB_ACTIVE}><Gamepad2 className="size-6" aria-hidden="true" /><span className={TAB_LABEL}>Oyunlar</span></Link>
            <button type="button" aria-label="Oluştur" className={TAB} onClick={() => setCreating(true)}>
              <span className="mc-create-glow -my-1.5 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground"><Plus className="size-7" strokeWidth={3} aria-hidden="true" /></span>
              <span className={TAB_LABEL} aria-hidden="true">Oluştur</span>
            </button>
            <Link to="/topluluk" className={TAB} activeProps={TAB_ACTIVE}><Radio className="size-6" aria-hidden="true" /><span className={TAB_LABEL}>Topluluk</span></Link>
            <Link to="/mesajlar" className={TAB} activeProps={TAB_ACTIVE}>
              <span className="relative"><MessageCircle className="size-6" aria-hidden="true" /><UnreadBadge count={unread} /></span><span className={TAB_LABEL}>Mesajlar</span>
            </Link>
          </div>
        </div>
      </nav>
    </div>
    <SheetContent side="right" aria-describedby={undefined} className="friends-push-panel flex max-w-none flex-col gap-0 border-l border-border p-0 pt-[env(safe-area-inset-top)] data-[state=open]:duration-250 data-[state=closed]:duration-250 sm:max-w-none motion-reduce:animate-none">
      <SheetTitle className="border-b border-border px-4 py-5 pr-12">Arkadaş bul</SheetTitle>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
        {friendsOpen ? <FriendsPanel onOpenProfile={() => setFriendsOpen(false)} /> : null}
      </div>
    </SheetContent>
    </Sheet>
  );
}
