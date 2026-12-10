import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { SidebarIcon } from "./sidebar-icon";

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
  { to: "/akis", label: "Akış", symbol: "feed" },
  { to: "/kesfet", label: "Oyuncuları keşfet", symbol: "globe" },
  { to: "/takim", label: "Takım bul", symbol: "game" },
  { to: "/mesajlar", label: "Mesajlar", symbol: "bottom-chat" },
] as const;

const ROW = "group h-13 w-full justify-start gap-3 rounded-lg px-2 text-[15px] font-medium text-foreground hover:bg-accent/50";

export function SidebarMenu({ unread, onOpen, onSignOut }: { unread: number; onOpen?: () => void; onSignOut: () => void }) {
  const me = useMe();
  return (
    <nav aria-label="Yan panel menüsü">
      <Group title="Benim">
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/u/$username" params={{ username: me.username }} onClick={onOpen}>
            <SidebarIcon name="profile" /><span className="min-w-0">Profilim</span>
            <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
          </Link>
        </Button>
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/u/$username" params={{ username: me.username }} hash="seviye" onClick={onOpen}>
            <SidebarIcon name="level" />Seviye ve XP
          </Link>
        </Button>
      </Group>
      <Group title="Cüzdan">
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/magaza" onClick={onOpen}>
            <SidebarIcon name="shop" />Market
          </Link>
        </Button>
      </Group>
      <Group title="Sosyal">
        <Button asChild variant="ghost" className={ROW}><Link to="/topluluk" onClick={onOpen}><SidebarIcon name="people" />Topluluklar</Link></Button>
        {SOCIAL.map(({ to, label, symbol }) => (
          <Button key={to} asChild variant="ghost" className={ROW}>
            <Link to={to} onClick={onOpen} activeProps={{ className: "bg-primary/10 text-primary" }}>
              <SidebarIcon name={symbol} /><span className="min-w-0">{label}</span>
              {to === "/mesajlar" && unread > 0 ? <span className="ml-auto shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{unread > 99 ? "99+" : unread}<span className="sr-only"> okunmamış mesaj</span></span> : null}
            </Link>
          </Button>
        ))}
      </Group>
      <Group title="Hesap">
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/ayarlar" onClick={onOpen}><SidebarIcon name="settings" />Profili düzenle</Link>
        </Button>
        <Button variant="ghost" className={`${ROW} text-destructive hover:text-destructive`} onClick={onSignOut}>
          <SidebarIcon name="logout" />Çıkış yap
        </Button>
      </Group>
      <p className="px-2 pb-2 pt-5 text-sm font-bold">Mark<span className="text-primary">Chat</span></p>
    </nav>
  );
}