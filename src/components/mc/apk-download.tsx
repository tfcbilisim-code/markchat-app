import { Download } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { isInstalledApp } from "@/lib/app-install";

import { LogoMark } from "./logo";
import { SidebarIcon } from "./sidebar-icon";

/** Only browser visitors see the Android download, never installed app windows. */
export function ApkDownload() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)");
    const update = () => setVisible(!isInstalledApp(mode.matches, Reflect.get(navigator, "standalone") === true, document.referrer, navigator.userAgent));
    update();
    mode.addEventListener("change", update);
    return () => mode.removeEventListener("change", update);
  }, []);

  if (!visible) return null;

  return (
    <section aria-label="MarkChat Android uygulaması" className="m-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <LogoMark className="size-11" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">MarkChat App</h2>
          <p className="text-xs text-muted-foreground">Android uygulaması · APK</p>
        </div>
        <SidebarIcon name="menu-apk" className="size-12" />
      </div>
      <Button asChild className="mt-3 w-full rounded-full">
        <a href="/downloads/Markchat.apk" download="Markchat.apk"><Download aria-hidden="true" />İndir</a>
      </Button>
    </section>
  );
}