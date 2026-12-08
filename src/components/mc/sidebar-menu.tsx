import { Link } from "@tanstack/react-router";
import { ChevronRight, LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { FRAMES } from "@/lib/frames";

import { useMe } from "./use-me";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-border/70 pb-4 last:border-0">
      <h2 className="px-2 pb-2 pt-5 text-xs font-bold uppercase text-muted-foreground">{title}</h2>
      <div className="space-y-1">{children}</div>
    </section>
  );
}

const SOCIAL = [
  { to: "/akis", label: "Akış", symbol: "🔥" },
  { to: "/kesfet", label: "Oyuncuları keşfet", symbol: "🌍" },
  { to: "/takim", label: "Takım bul", symbol: "🎮" },
  { to: "/mesajlar", label: "Mesajlar", symbol: "💬" },
] as const;

const ROW = "group h-13 w-full justify-start gap-3 rounded-lg px-2 text-[15px] font-medium text-foreground hover:bg-accent/50";
const SYMBOL = "inline-flex size-9 shrink-0 items-center justify-center text-[28px] motion-safe:transition-transform motion-safe:group-hover:scale-110";

export function SidebarMenu({ unread, onOpen, onSignOut }: { unread: number; onOpen?: () => void; onSignOut: () => void }) {
  const me = useMe();
  return (
    <nav aria-label="Yan panel menüsü">
      <Group title="Benim">
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/u/$username" params={{ username: me.username }} onClick={onOpen}>
            <span aria-hidden="true" className={SYMBOL}>👤</span><span className="min-w-0">Profilim</span>
            <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
          </Link>
        </Button>
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/u/$username" params={{ username: me.username }} hash="seviye" onClick={onOpen}>
            <span aria-hidden="true" className={SYMBOL}>🏆</span>Seviye ve XP
          </Link>
        </Button>
      </Group>
      <Group title="Görünüm">
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button asChild variant="secondary" className="group h-17 min-w-0 justify-start gap-2 rounded-lg border border-border px-2.5 text-xs font-bold">
            <Link to="/ayarlar" hash="cerceveler" onClick={onOpen}>
              <span className="relative size-9 shrink-0" aria-hidden="true">
                <img src={FRAMES[0]?.url} alt="" className="absolute inset-0 size-full object-contain motion-safe:transition-transform motion-safe:group-hover:scale-110" />
              </span>
              <span className="min-w-0">Çerçeveler</span>
            </Link>
          </Button>
          <Button asChild variant="secondary" className="group h-17 min-w-0 justify-start gap-2 rounded-lg border border-border px-2.5 text-xs font-bold">
            <Link to="/ayarlar" hash="arka-plan" onClick={onOpen}>
              <span aria-hidden="true" className="shrink-0 text-[28px]">🎨</span><span className="min-w-0 whitespace-normal text-left">Profil arka planı</span>
            </Link>
          </Button>
        </div>
      </Group>
      <Group title="Cüzdan">
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/ayarlar" hash="cerceveler" onClick={onOpen}>
            <span aria-hidden="true" className={SYMBOL}>💰</span>Jetonlarım
          </Link>
        </Button>
      </Group>
      <Group title="Sosyal">
        {SOCIAL.map(({ to, label, symbol }) => (
          <Button key={to} asChild variant="ghost" className={ROW}>
            <Link to={to} onClick={onOpen} activeProps={{ className: "bg-primary/10 text-primary" }}>
              <span aria-hidden="true" className={SYMBOL}>{symbol}</span><span className="min-w-0">{label}</span>
              {to === "/mesajlar" && unread > 0 ? <span className="ml-auto shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{unread > 99 ? "99+" : unread}<span className="sr-only"> okunmamış mesaj</span></span> : null}
            </Link>
          </Button>
        ))}
      </Group>
      <Group title="Hesap">
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/ayarlar" onClick={onOpen}><span aria-hidden="true" className={SYMBOL}>⚙️</span>Profili düzenle</Link>
        </Button>
        <Button variant="ghost" className={`${ROW} text-destructive hover:text-destructive`} onClick={onSignOut}>
          <span className="flex size-9 shrink-0 items-center justify-center"><LogOut className="size-6" /></span>Çıkış yap
        </Button>
      </Group>
      <p className="px-2 pb-2 pt-5 text-sm font-bold">Mark<span className="text-primary">Chat</span></p>
    </nav>
  );
}