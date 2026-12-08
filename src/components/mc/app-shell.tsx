import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Compass, Home, LogOut, MessageCircle, Settings, Swords, User } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { unreadCountQuery } from "@/lib/data";

import { Logo } from "./logo";
import { TrendingGames } from "./trending";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

const NAV = [
  { to: "/akis", label: "Akış", icon: Home },
  { to: "/kesfet", label: "Keşfet", icon: Compass },
  { to: "/takim", label: "Takım bul", icon: Swords },
  { to: "/mesajlar", label: "Mesajlar", icon: MessageCircle },
] as const;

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
  const { data: unread = 0 } = useQuery(unreadCountQuery(me.id));

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen ambient-bg">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl lg:hidden">
        <div className="grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4">
          <Link to="/akis" aria-label="MarkChat akış">
            <Logo />
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label="Hesap menüsü" className="rounded-full">
                <UserAvatar person={me} className="size-9 text-xs" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">@{me.username}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/u/$username" params={{ username: me.username }}>
                  <User /> Profilim
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/ayarlar">
                  <Settings /> Profili düzenle
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void handleSignOut()}>
                <LogOut /> Çıkış yap
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-6 lg:px-6 xl:grid-cols-[16rem_minmax(0,1fr)_19rem]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen flex-col py-6 lg:flex">
          <Link to="/akis" aria-label="MarkChat akış" className="px-3">
            <Logo />
          </Link>
          <nav aria-label="Ana menü" className="mt-8 space-y-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                activeProps={{ className: "bg-primary/15 text-primary shadow-glow" }}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {to === "/mesajlar" ? <UnreadBadge count={unread} /> : null}
                </span>
                {label}
              </Link>
            ))}
            <Link
              to="/u/$username"
              params={{ username: me.username }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-primary/15 text-primary shadow-glow" }}
            >
              <User className="size-5" /> Profilim
            </Link>
          </nav>
          <div className="mt-auto panel p-3">
            <Link
              to="/u/$username"
              params={{ username: me.username }}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3"
            >
              <UserAvatar person={me} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{me.display_name || me.username}</span>
                <span className="block truncate text-xs text-muted-foreground">@{me.username}</span>
              </span>
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button asChild variant="secondary" size="sm" className="rounded-full">
                <Link to="/ayarlar">
                  <Settings /> Düzenle
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={() => void handleSignOut()}>
                <LogOut /> Çıkış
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
