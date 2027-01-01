import { Download, Share, Smartphone, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getDevicePlatform, isInstalledApp, type DevicePlatform } from "@/lib/app-install";

import { LogoMark } from "./logo";
import { SidebarIcon } from "./sidebar-icon";

const UPDATE_WINDOW_MS = 48 * 60 * 60 * 1000;

interface ApkMeta {
  updatedAt?: string;
  versionCode?: number;
}

/** Browser visitors get platform-specific installation help; app windows get no card. */
export function ApkDownload() {
  const [visible, setVisible] = useState(false);
  const [platform, setPlatform] = useState<DevicePlatform | null>(null);
  const [meta, setMeta] = useState<ApkMeta | null>(null);
  const [hasUpdate, setHasUpdate] = useState(false);

  useEffect(() => {
    setPlatform(getDevicePlatform());
    const mode = window.matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)");
    const update = () => setVisible(!isInstalledApp(mode.matches, Reflect.get(navigator, "standalone") === true, document.referrer, navigator.userAgent));
    update();
    mode.addEventListener("change", update);
    window.addEventListener("pageshow", update);
    return () => {
      mode.removeEventListener("change", update);
      window.removeEventListener("pageshow", update);
    };
  }, []);

  useEffect(() => {
    if (!visible || !platform || platform === "ios") return;
    let active = true;
    fetch("/downloads/apk-meta.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ApkMeta | null) => {
        if (!active || !data?.updatedAt) return;
        setMeta(data);
        const updatedMs = Date.parse(data.updatedAt);
        if (Number.isNaN(updatedMs)) return;
        const remaining = UPDATE_WINDOW_MS - (Date.now() - updatedMs);
        setHasUpdate(remaining > 0 && remaining <= UPDATE_WINDOW_MS);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [visible, platform]);

  if (!visible || !platform) return null;

  if (platform === "ios") {
    return (
      <section aria-label="MarkChat iOS uygulaması" className="m-4 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-3">
          <LogoMark className="size-11 shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold">MarkChat App</h2>
            <p className="text-xs text-muted-foreground">iPhone / iPad · Ana ekrana ekle</p>
          </div>
          <Smartphone className="size-8 shrink-0 text-primary" aria-hidden="true" />
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="mt-3 w-full rounded-full"><Download aria-hidden="true" />iOS için kur</Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border-0 bg-dialog-surface text-dialog-ink sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>MarkChat’i ana ekrana ekle</DialogTitle>
              <DialogDescription className="text-dialog-muted">iOS’ta ekleme işlemini Safari’den tamamlaman gerekiyor.</DialogDescription>
            </DialogHeader>
            <IosInstallSteps />
            <p className="text-sm text-dialog-muted">Ana ekrandaki MarkChat simgesinden açtığında bu kurulum kartı görünmez.</p>
            <DialogFooter>
              <DialogClose asChild><Button variant="ghost" className="text-primary hover:bg-primary/10 hover:text-primary">Anladım</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    );
  }

  const href = meta?.versionCode ? `/downloads/Markchat.apk?v=${meta.versionCode}` : "/downloads/Markchat.apk";

  return (
    <section aria-label="MarkChat Android uygulaması" className="m-4 rounded-2xl border border-border bg-card p-4">
      {hasUpdate ? (
        <div role="status" className="mb-3 flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
          <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Yeni güncelleme</span>
        </div>
      ) : null}
      <div className="flex items-center gap-3">
        <LogoMark className="size-11" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">MarkChat App</h2>
          <p className="text-xs text-muted-foreground">Android uygulaması · APK</p>
        </div>
        <SidebarIcon name="menu-apk" className="size-12" />
      </div>
      <Button asChild className="mt-3 w-full rounded-full">
        <a href={href} download="Markchat.apk"><Download aria-hidden="true" />İndir</a>
      </Button>
    </section>
  );
}

/** The Safari steps for adding MarkChat to the iPhone home screen. */
export function IosInstallSteps() {
  return (
    <ol className="list-decimal space-y-3 pl-5 text-sm">
      <li>Bu siteyi <strong>Safari</strong>’de aç.</li>
      <li><Share className="mr-1 inline size-4 align-text-bottom" aria-hidden="true" /><strong>Paylaş</strong> simgesine dokun. Görünmüyorsa önce <strong>…</strong> menüsünü aç.</li>
      <li><strong>Ana Ekrana Ekle</strong> seçeneğini seç. Görünmüyorsa paylaşım listesini aşağı kaydır.</li>
      <li>Sunuluyorsa <strong>Web Uygulaması Olarak Aç</strong> seçeneğini açık tut ve <strong>Ekle</strong>’ye dokun.</li>
    </ol>
  );
}
