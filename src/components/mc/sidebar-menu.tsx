import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { LanguagePicker } from "./language-picker";
import { SidebarIcon } from "./sidebar-icon";
import { useMe } from "./use-me";

/** Rows of the reference sidebar, in its order and with its icons. */
const ITEMS = [
  { to: "/gunluk-hediye", label: "Günlük Hediye", icon: "menu-gift" },
  { to: "/oyun-odalari", label: "Canlı Odalar", icon: "menu-room" },
  { to: "/istatistikler", label: "İstatistiklerim", icon: "menu-stats" },
  { to: "/turnuvalar", label: "Turnuvalar", icon: "menu-tournament" },
  { to: "/etkinlikler", label: "Etkinlikler", icon: "menu-trophy" },
  { to: "/onayli-oyuncu", label: "Onaylı oyuncu ol!", icon: "menu-verified" },
  { to: "/skor", label: "Skor Tahtası", icon: "menu-scoreboard" },
  { to: "/oyunlarim", label: "Oyunlarım", icon: "menu-gamepad" },
  { to: "/topluluk", label: "Topluluklar", icon: "menu-community" },
  { to: "/davet", label: "Arkadaşlarını Davet Et & Ödül Kazan", icon: "menu-invite" },
  { to: "/kuponlar", label: "Kuponlarım", icon: "menu-coupon" },
  { to: "/aktiflik-durumum", label: "Aktiflik Durumum", icon: "menu-activity" },
  { to: "/minecraft", label: "Minecraft Dünyaları ve Modları", icon: "menu-minecraft" },
  { to: "/engellenenler", label: "Engellenenler", icon: "menu-blocked" },
] as const;

/** Desktop has no bottom bar, so its sidebar also carries the main sections. */
const MAIN = [
  { to: "/kesfet", label: "Keşfet", icon: "bottom-discover" },
  { to: "/takim", label: "Takım bul", icon: "bottom-team" },
  { to: "/bildirimler", label: "Bildirimler", icon: "notifications" },
] as const;

const ROW = "group h-11 w-full justify-start gap-3 rounded-none px-1 text-[0.95rem] font-normal hover:bg-sidebar-accent";

export function SidebarMenu({ alerts = 0, main = false, onOpen, onSignOut }: { alerts?: number; main?: boolean; onOpen?: () => void; onSignOut: () => void }) {
  const me = useMe();
  const version = useAppVersion();
  return (
    <nav aria-label="Yan panel menüsü" className="bg-sidebar px-4 pb-8 pt-2">
      {main ? (
        <div className="mb-2 border-b border-border pb-2">
          {MAIN.map(({ to, label, icon }) => (
            <Button key={to} asChild variant="ghost" className={ROW}>
              <Link to={to} activeProps={{ className: "text-primary" }}>
                <SidebarIcon name={icon} className="size-7" />
                <span className="min-w-0 flex-1 text-left">{label}</span>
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
              <SidebarIcon name={icon} className={icon === "menu-verified" ? "size-10 -mx-1.5" : "size-7"} />
              <span className="min-w-0 flex-1 whitespace-normal text-left leading-tight">{label}</span>
            </Link>
          </Button>
        ))}
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <Button asChild variant="ghost" className={ROW}>
          <Link to="/yuzen-baloncuk" onClick={onOpen} activeProps={{ className: "text-primary" }}>
            Yüzen Baloncuk
          </Link>
        </Button>
        <Button asChild variant="ghost" className="h-auto w-full justify-start rounded-none px-1 py-3 text-left hover:bg-sidebar-accent">
          <Link to="/ayarlar" onClick={onOpen}>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.95rem] font-normal">Ayarlar</span>
              <span className="mt-0.5 block whitespace-normal text-xs font-normal text-muted-foreground">Bildirimler, şifre, e-posta, destek ve kullanıcı sözleşmesi buradadır.</span>
            </span>
            <SidebarIcon name="settings" className="size-7" />
          </Link>
        </Button>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-1 py-3">
          <span className="min-w-0">
            <label htmlFor="menu-dil" className="block text-[0.95rem]">Dil</label>
          </span>
          <LanguagePicker id="menu-dil" {...(me.is_guest ? {} : { userId: me.id })} />
        </div>
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <Button variant="ghost" className="h-11 w-full justify-start rounded-none px-1 text-[0.95rem] font-normal text-primary hover:bg-sidebar-accent hover:text-primary" onClick={onSignOut}>{me.is_guest ? "Giriş yap" : "Çıkış yap"}</Button>
        <p className="mt-4 px-1 text-xs leading-relaxed text-muted-foreground">
          MARK CHAT İnc,
          {version ? <span className="block">Sürüm {version}</span> : null}
        </p>
      </div>
    </nav>
  );
}

/**
 * The app version, matching the Android app's version name (1.<build number>).
 * Read from the APK build info the release workflow publishes, so it updates with each new build.
 */
function useAppVersion(): string | null {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/downloads/apk-meta.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { versionCode?: number } | null) => {
        if (active && typeof data?.versionCode === "number") setVersion(`1.${data.versionCode}`);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  return version;
}
