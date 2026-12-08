import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Compass, Home, LogOut, Menu, MessageCircle, Settings, Swords, User } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { unreadCountQuery } from "@/lib/data";

import { Logo } from "./logo";
import { TrendingGames } from "./trending";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";
import { SidebarProfile } from "./sidebar-profile";

const NAV = [
  { to: "/akis", label: "Akış", icon: Home, tone: "bg-nav-feed/15 text-nav-feed ring-nav-feed/25" },
  { to: "/kesfet", label: "Keşfet", icon: Compass, tone: "bg-nav-discover/15 text-nav-discover ring-nav-discover/25" },
  { to: "/takim", label: "Takım bul", icon: Swords, tone: "bg-nav-team/15 text-nav-team ring-nav-team/25" },
  { to: "/mesajlar", label: "Mesajlar", icon: MessageCircle, tone: "bg-nav-messages/15 text-nav-messages ring-nav-messages/25" },
] as const;

const ICON_BADGE = "relative flex size-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset transition-transform motion-safe:group-hover:scale-110 motion-safe:group-focus-visible:scale-110 [&>svg]:size-5";

function UnreadBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4.5 text-primary-foreground shadow-glow">
      <span className="sr-only">Okunmamış mesaj: </span>
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const [panelOpen, setPanelOpen] = useState(false);
  const { data: unread = 0 } = useQuery(unreadCountQuery(me.id));

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  if (pathname.startsWith("/u/")) {
    return (
      <div className="min-h-screen ambient-bg">
        <header className="sticky top-0 z-40 border-b border-border bg-background">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
            <Button asChild variant="ghost" size="icon">
              <Link to="/akis" aria-label="Akışa dön"><ArrowLeft /></Link>
            </Button>
            <span className="font-bold">Profil</span>
            <Link to="/akis" aria-label="MarkChat akış" className="ml-auto"><Logo /></Link>
          </div>
        </header>
        <main className="px-4 py-5 sm:px-6">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen ambient-bg">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl lg:hidden">
        <div className="grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={panelOpen} onOpenChange={setPanelOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Yan paneli aç"><Menu /></Button>
              </SheetTrigger>
              <SheetContent side="left" aria-describedby={undefined} className="flex w-[min(20rem,88vw)] flex-col gap-5 overflow-y-auto p-4 pt-6">
                <SheetTitle className="pr-8"><Logo /></SheetTitle>
                <SidebarProfile onOpen={() => setPanelOpen(false)} />
                <nav aria-label="Yan panel menüsü" className="space-y-1">
                  {NAV.map(({ to, label, icon: Icon, tone }) => (
                    <Button key={to} asChild variant="ghost" className="group h-12 w-full justify-start gap-3 px-3">
                      <Link to={to} onClick={() => setPanelOpen(false)} activeProps={{ className: "bg-accent text-foreground" }}>
                        <span className={`${ICON_BADGE} ${tone}`}><Icon />{to === "/mesajlar" ? <UnreadBadge count={unread} /> : null}</span>
                        {label}
                      </Link>
                    </Button>
                  ))}
                  <Button asChild variant="ghost" className="group h-12 w-full justify-start gap-3 px-3">
                    <Link to="/ayarlar" onClick={() => setPanelOpen(false)}>
                      <span className={`${ICON_BADGE} bg-nav-settings/15 text-nav-settings ring-nav-settings/25`}><Settings /></span>
                      Profili düzenle
                    </Link>
                  </Button>
                </nav>
                <Button variant="ghost" className="group mt-auto h-12 shrink-0 justify-start gap-3 px-3" onClick={() => { setPanelOpen(false); void handleSignOut(); }}>
                  <span className={`${ICON_BADGE} bg-destructive/15 text-destructive ring-destructive/25`}><LogOut /></span>
                  Çıkış yap
                </Button>
              </SheetContent>
            </Sheet>
            <Link to="/akis" aria-label="MarkChat akış"><Logo /></Link>
          </div>
          <Link to="/u/$username" params={{ username: me.username }} aria-label="Profilim">
            <UserAvatar person={me} className="size-9 text-xs" />
          </Link>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-6 lg:px-6 xl:grid-cols-[16rem_minmax(0,1fr)_19rem]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen flex-col gap-5 overflow-y-auto py-6 lg:flex">
          <Link to="/akis" aria-label="MarkChat akış" className="px-3">
            <Logo />
          </Link>
          <SidebarProfile />
          <nav aria-label="Ana menü" className="space-y-1">
            {NAV.map(({ to, label, icon: Icon, tone }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-3 rounded-lg px-3 py-2 font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                activeProps={{ className: "bg-primary/15 text-primary shadow-glow" }}
              >
                <span className={`${ICON_BADGE} ${tone}`}>
                  <Icon />
                  {to === "/mesajlar" ? <UnreadBadge count={unread} /> : null}
                </span>
                {label}
              </Link>
            ))}
            <Link
              to="/u/$username"
              params={{ username: me.username }}
              className="group flex items-center gap-3 rounded-lg px-3 py-2 font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-primary/15 text-primary shadow-glow" }}
            >
              <span className={`${ICON_BADGE} bg-nav-profile/15 text-nav-profile ring-nav-profile/25`}><User /></span> Profilim
            </Link>
          </nav>
          <div className="mt-auto border-t border-border pt-3">
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="secondary" size="sm" className="rounded-full">
                <Link to="/ayarlar">
                  <Settings className="text-nav-settings" /> Düzenle
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={() => void handleSignOut()}>
                <LogOut className="text-destructive" /> Çıkış
              </Button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 px-4 pb-28 pt-5 lg:px-0 lg:pb-10 lg:pt-6">
          {!me.onboarded ? (
            <Link
              to="/ayarlar"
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

        <aside className="sticky top-0 hidden h-screen space-y-4 overflow-y-auto py-6 xl:block">
          <TrendingGames />
          <section className="panel p-5 text-sm">
            <h2 className="text-base font-bold">MarkChat'e hoş geldin</h2>
            <p className="mt-2 text-muted-foreground">
              Burada gördüğün herkes gerçek bir oyuncu. Arkadaşlarını davet et, topluluğu birlikte büyütün.
            </p>
          </section>
        </aside>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Alt menü"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <span className="relative">
                <Icon className="size-5.5" />
                {to === "/mesajlar" ? <UnreadBadge count={unread} /> : null}
              </span>
              {label}
            </Link>
          ))}
          <Link
            to="/u/$username"
            params={{ username: me.username }}
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-muted-foreground"
            activeProps={{ className: "text-primary" }}
          >
            <User className="size-5.5" />
            Profil
          </Link>
        </div>
      </nav>
    </div>
  );
}
