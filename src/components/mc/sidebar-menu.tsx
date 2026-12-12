import { Link } from "@tanstack/react-router";
import { ChevronDown, MonitorUp, Radio } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SidebarIcon } from "./sidebar-icon";

/** Rows of the reference sidebar, in its order and with its icons. */
const ITEMS = [
  { to: "/istatistikler", label: "İstatistiklerim", icon: "menu-stats" },
  { to: "/turnuvalar", label: "Turnuvalar", icon: "menu-tournament" },
  { to: "/nft", label: "NFT Pazarı", icon: "menu-nft" },
  { to: "/etkinlikler", label: "Etkinlikler", icon: "menu-trophy" },
  { to: "/skor", label: "Skor Tahtası", icon: "menu-scoreboard" },
  { to: "/oyunlarim", label: "Oyunlarım", icon: "menu-gamepad" },
  { to: "/topluluk", label: "Topluluklar", icon: "menu-community" },
  { to: "/davet", label: "Arkadaşlarını Davet Et & Ödül Kazan", icon: "menu-invite" },
  { to: "/kuponlar", label: "Kuponlarım", icon: "menu-coupon" },
] as const;

/** Desktop has no bottom bar, so its sidebar also carries the main sections. */
const MAIN = [
  { to: "/akis", label: "Akış", icon: "bottom-feed" },
  { to: "/kesfet", label: "Keşfet", icon: "bottom-discover" },
  { to: "/takim", label: "Takım bul", icon: "bottom-team" },
  { to: "/mesajlar", label: "Mesajlar", icon: "bottom-chat" },
  { to: "/bildirimler", label: "Bildirimler", icon: "notifications" },
] as const;

const ROW = "group h-14 w-full justify-start gap-4 rounded-none px-1 text-[1.05rem] font-normal hover:bg-sidebar-accent";

export function SidebarMenu({ unread, alerts = 0, main = false, onOpen, onSignOut }: { unread: number; alerts?: number; main?: boolean; onOpen?: () => void; onSignOut: () => void }) {
  const [help, setHelp] = useState(false);
  return (
    <nav aria-label="Yan panel menüsü" className="bg-sidebar px-5 pb-8 pt-2">
      {main ? (
        <div className="mb-2 border-b border-border pb-2">
          {MAIN.map(({ to, label, icon }) => (
            <Button key={to} asChild variant="ghost" className={ROW}>
              <Link to={to} activeProps={{ className: "text-primary" }}>
                <SidebarIcon name={icon} className="size-10" />
                <span className="min-w-0 flex-1 text-left">{label}</span>
                {to === "/mesajlar" && unread > 0 ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{unread > 99 ? "99+" : unread}</span> : null}
                {to === "/bildirimler" && alerts > 0 ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{alerts > 99 ? "99+" : alerts}</span> : null}
              </Link>
            </Button>
          ))}
        </div>
      ) : null}
      <div>
        {ITEMS.map(({ to, label, icon }) => (
          <Button key={to} asChild variant="ghost" className={ROW}>
            <Link to={to} onClick={onOpen} activeProps={{ className: "text-primary" }}>
              <SidebarIcon name={icon} className="size-10" />
              <span className="min-w-0 flex-1 whitespace-normal text-left leading-tight">{label}</span>
            </Link>
          </Button>
        ))}
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/canli-yayin" onClick={onOpen} activeProps={{ className: "text-primary" }}>
            <span className="flex size-10 shrink-0 items-center justify-center text-primary"><Radio className="size-7" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1 text-left">Çoklu Yayın</span>
          </Link>
        </Button>
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/ekran-kaydi" onClick={onOpen} activeProps={{ className: "text-primary" }}>
            <span className="flex size-10 shrink-0 items-center justify-center text-primary"><MonitorUp className="size-7" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1 text-left">Ekran Kaydı</span>
          </Link>
        </Button>
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <Button asChild variant="ghost" className="h-auto w-full justify-start rounded-none px-1 py-3 text-left hover:bg-sidebar-accent">
          <Link to="/ayarlar" onClick={onOpen}>
            <span className="min-w-0 flex-1">
              <span className="block text-[1.05rem] font-normal">Ayarlar</span>
              <span className="mt-0.5 block whitespace-normal text-xs font-normal text-muted-foreground">Tema, ekran boyutu, bildirimler, şifre, e-posta ve destek buradadır.</span>
            </span>
            <SidebarIcon name="settings" className="size-8" />
          </Link>
        </Button>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-1 py-3">
          <span className="min-w-0">
            <span className="block text-[1.05rem]">İçerik Dili</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">MarkChat şu anda yalnızca Türkçe.</span>
          </span>
          <span className="text-sm font-semibold text-muted-foreground">Türkçe</span>
        </div>
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <Button variant="ghost" className={ROW} aria-expanded={help} onClick={() => setHelp(!help)}>
          <SidebarIcon name="help" className="size-8" />
          <span className="min-w-0 flex-1 text-left">Yardım</span>
          <ChevronDown className={cn("size-5 transition-transform", help && "rotate-180")} />
        </Button>
        {help ? (
          <ul className="space-y-2 px-1 pb-3 text-sm text-muted-foreground">
            <li><strong className="text-foreground">Jeton:</strong> gönderi, yorum, beğeni, takipçi, günlük ödül, davet ve kuponla kazanılır.</li>
            <li><strong className="text-foreground">Market:</strong> üstteki jeton düğmesinden çerçeve ve pet alabilirsin.</li>
            <li><strong className="text-foreground">NFT:</strong> 1000 jetona kendi NFT'ni oluşturur, istediğin fiyata satışa koyarsın.</li>
            <li><strong className="text-foreground">Seviye:</strong> XP kazandıkça yükselir; profilinde ve skor tahtasında görünür.</li>
          </ul>
        ) : null}
        <Button variant="ghost" className="h-12 w-full justify-start rounded-none px-1 text-[1.05rem] font-normal text-primary hover:bg-sidebar-accent hover:text-primary" onClick={onSignOut}>Çıkış yap</Button>
      </div>
    </nav>
  );
}
