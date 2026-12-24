import { Download, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { isInstalledApp } from "@/lib/app-install";

import { LogoMark } from "./logo";
import { SidebarIcon } from "./sidebar-icon";

const UPDATE_WINDOW_MS = 48 * 60 * 60 * 1000;

interface ApkMeta {
  updatedAt?: string;
  versionCode?: number;
}

/** Only browser visitors see the Android download, never installed app windows. */
export function ApkDownload() {
  const [visible, setVisible] = useState(false);
  const [meta, setMeta] = useState<ApkMeta | null>(null);
  const [hoursLeft, setHoursLeft] = useState<number | null>(null);

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)");
    const update = () => setVisible(!isInstalledApp(mode.matches, Reflect.get(navigator, "standalone") === true, document.referrer, navigator.userAgent));
    update();
    mode.addEventListener("change", update);
    return () => mode.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    fetch("/downloads/apk-meta.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ApkMeta | null) => {
        if (!active || !data?.updatedAt) return;
        setMeta(data);
        const updatedMs = Date.parse(data.updatedAt);
        if (Number.isNaN(updatedMs)) return;
        const remaining = UPDATE_WINDOW_MS - (Date.now() - updatedMs);
        setHoursLeft(remaining > 0 && remaining <= UPDATE_WINDOW_MS ? Math.ceil(remaining / (60 * 60 * 1000)) : null);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [visible]);

  if (!visible) return null;

  const href = meta?.versionCode ? `/downloads/Markchat.apk?v=${meta.versionCode}` : "/downloads/Markchat.apk";

  return (
    <section aria-label="MarkChat Android uygulaması" className="m-4 rounded-2xl border border-border bg-card p-4">
      {hoursLeft !== null ? (
        <div role="status" className="mb-3 flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
          <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Yeni güncelleme · {hoursLeft} saat kaldı</span>
        </div>
      ) : null}
      <div className="flex items-center gap-3">
        <LogoMark className="size-11" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">MarkChat App</h2>
          <p className="text-xs text-muted-foreground">
            {hoursLeft !== null ? "Yeni APK sürümü hazır" : "Android uygulaması · APK"}
          </p>
        </div>
        <SidebarIcon name="menu-apk" className="size-12" />
      </div>
      <Button asChild className="mt-3 w-full rounded-full">
        <a href={href} download="Markchat.apk"><Download aria-hidden="true" />İndir</a>
      </Button>
    </section>
  );
}
