import { Apple, ArrowRight, ChevronDown, Download, Gamepad2, MessageCircle, Sparkles, Store, Users } from "lucide-react";
import { useEffect, useState } from "react";

import demoFeed from "@/assets/showroom/demo-akis.jpg";
import demoMarket from "@/assets/showroom/demo-market.jpg";
import winterNight from "@/assets/winter/kis-gecesi.jpg";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DECORATIONS } from "@/lib/decorations";
import { FRAMES } from "@/lib/frames";
import { SHOP_BADGES } from "@/lib/shop-items";
import { AGREEMENT_ARTICLES, AGREEMENT_META } from "@/lib/user-agreement";

import { IosInstallSteps } from "./apk-download";
import { Logo } from "./logo";
import { FrameShine, ItemArt } from "./user-avatar";

const WINTER_ITEMS = [
  ...FRAMES.filter((f) => [32, 33, 34].includes(f.id)).map((f) => ({ name: f.name, url: f.url, kind: "Çerçeve" })),
  ...DECORATIONS.filter((d) => [27, 28, 29].includes(d.id)).map((d) => ({ name: d.name, url: d.url, kind: "Dekorasyon" })),
  ...SHOP_BADGES.filter((b) => [4, 5, 6].includes(b.id)).map((b) => ({ name: b.name, url: b.url, kind: "Rozet" })),
];

const FEATURES = [
  { icon: Gamepad2, title: "Oyun odaları", text: "Minecraft, Roblox, Brawl Stars… Oda aç, takımını topla." },
  { icon: MessageCircle, title: "Sohbet", text: "Arkadaşlarınla mesajlaş, kış balonlarıyla yaz." },
  { icon: Users, title: "Topluluklar", text: "Oyununun topluluğunu kur ya da birine katıl." },
  { icon: Store, title: "Market", text: "Çerçeve, rozet ve profil dekorasyonlarıyla tarzını yap." },
];

/** Android APK address, with the published version so phones fetch the newest file. */
function useApkHref() {
  const [href, setHref] = useState("/downloads/Markchat.apk");
  useEffect(() => {
    let active = true;
    fetch("/downloads/apk-meta.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { versionCode?: number } | null) => {
        if (active && data?.versionCode) setHref(`/downloads/Markchat.apk?v=${data.versionCode}`);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  return href;
}

function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[2.4rem] border border-white/10 bg-[#1b1c22] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.55)] ${className}`}>
      <div className="relative overflow-hidden rounded-[2rem] bg-[#14151B]">{children}</div>
    </div>
  );
}

/** A miniature of a live game room: winter scene, viewer count and chat lines. */
function LiveRoomDemo() {
  const frame = FRAMES.find((f) => f.id === 33);
  return (
    <PhoneFrame className="mx-auto w-[min(19rem,82vw)]">
      <div className="relative aspect-[9/17]">
        <img src={winterNight} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/80" />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between">
          <span className="rounded-md bg-red-600 px-2 py-0.5 text-xs font-black text-white">CANLI</span>
          <span className="rounded-md bg-black/55 px-2 py-0.5 text-xs font-bold text-white">👁 1.284</span>
        </div>
        <div className="absolute left-4 top-12 flex items-center gap-3">
          <span className="relative grid size-12 place-items-center">
            <span className="size-9 rounded-full bg-gradient-to-br from-orange-400 to-rose-500" />
            {frame ? <FrameShine url={frame.url} className="absolute -inset-2" /> : null}
          </span>
          <span className="text-sm font-bold text-white drop-shadow">mert · Minecraft</span>
        </div>
        <div className="absolute inset-x-3 bottom-3 space-y-2 text-[13px] text-white">
          <p><b className="text-orange-300">ali:</b> abi şu köyü bi daha gezelim</p>
          <p className="rounded-full bg-gradient-to-r from-orange-500 to-fuchsia-600 px-3 py-1.5 font-bold">🪙 deniz 300 jeton gönderdi 🎉</p>
          <p className="rounded-full border-2 border-amber-300 bg-gradient-to-r from-indigo-900 to-fuchsia-800 px-3 py-1.5 font-bold">✨ <span className="text-amber-300">elif</span> odaya katıldı</p>
          <p><b className="text-orange-300">zeynep:</b> kış çerçevesi çok iyi olmuş ❄️</p>
        </div>
      </div>
    </PhoneFrame>
  );
}

function InstallButtons({ apkHref, onContinue }: { apkHref: string; onContinue: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-xs flex-col gap-3">
      <a href={apkHref} download="Markchat.apk"
        className="flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-orange-500 to-orange-600 px-6 py-3.5 text-white shadow-[0_10px_40px_rgba(249,115,22,0.45)] transition active:scale-[0.98]">
        <Download className="size-6" aria-hidden="true" />
        <span className="text-left leading-tight">
          <span className="block text-[11px] font-semibold opacity-85">ANDROID</span>
          <span className="block text-lg font-black">APK İNDİR</span>
        </span>
      </a>
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className="flex items-center justify-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-6 py-3.5 text-white transition active:scale-[0.98]">
            <Apple className="size-6" aria-hidden="true" />
            <span className="text-left leading-tight">
              <span className="block text-[11px] font-semibold opacity-70">IPHONE / IPAD</span>
              <span className="block text-lg font-black">İOS İÇİN EKLE</span>
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[80dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border-0 bg-dialog-surface text-dialog-ink sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>MarkChat’i ana ekrana ekle</DialogTitle>
            <DialogDescription className="text-dialog-muted">iOS’ta ekleme işlemini Safari’den tamamlaman gerekiyor.</DialogDescription>
          </DialogHeader>
          <IosInstallSteps />
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost" className="text-primary hover:bg-primary/10 hover:text-primary">Anladım</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <button type="button" onClick={onContinue}
        className="flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-bold text-white/80 underline-offset-4 transition hover:text-white hover:underline">
        WEB’DE DEVAM ET <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Web showroom shown before the web app: what MarkChat is, demo screens and install choices. */
export function Showroom({ onContinue }: { onContinue: () => void }) {
  const apkHref = useApkHref();
  return (
    <div data-testid="showroom" className="min-h-dvh overflow-x-hidden bg-[#0b0b10] text-white">
      <header className="app-safe-top sticky top-0 z-20 border-b border-white/5 bg-[#0b0b10]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Logo className="w-[130px]" />
          <button type="button" onClick={onContinue} className="rounded-xl border border-white/12 px-3 py-1.5 text-sm font-bold text-white/85">Web’de aç</button>
        </div>
      </header>

      <section className="relative px-5 pb-16 pt-12 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_10%_10%,rgba(234,88,12,0.35),transparent_70%),radial-gradient(55%_45%_at_95%_5%,rgba(147,51,234,0.3),transparent_70%)]" />
        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/10 px-4 py-1.5 text-sm font-semibold text-orange-300">
            <span className="size-2 animate-pulse rounded-full bg-red-500" /> Oyuncular şu an çevrimiçi
          </span>
          <h1 className="mt-6 text-[2.2rem] font-black leading-[1.05] tracking-tight sm:text-6xl">
            Sohbet et, paylaş,<br />
            <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-fuchsia-500 bg-clip-text text-transparent">birlikte oyna.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">
            MarkChat oyuncuların sosyal ağı. Gönderi paylaş, oyun odası açıp takımını topla, topluluklara katıl ve profilini kış koleksiyonuyla süsle.
          </p>
          <div className="mt-8"><InstallButtons apkHref={apkHref} onContinue={onContinue} /></div>
        </div>
        <div className="relative mt-14"><LiveRoomDemo /></div>
      </section>

      <section className="px-5 py-14">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Oyuncular için yapıldı</h2>
          <p className="mt-2 text-white/60">Hepsi tek uygulamada, ücretsiz.</p>
          <div className="mt-8 grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <span className="grid size-10 place-items-center rounded-xl bg-orange-500/15 text-orange-400"><Icon className="size-5" aria-hidden="true" /></span>
                <h3 className="mt-3 font-bold">{title}</h3>
                <p className="mt-1 text-sm text-white/60">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10">
        <h2 className="px-5 text-center text-2xl font-black tracking-tight">Uygulamadan görüntüler</h2>
        <div className="mx-auto mt-8 flex max-w-5xl snap-x snap-mandatory justify-start gap-5 overflow-x-auto px-5 pb-6 sm:justify-center">
          {[{ src: demoFeed, label: "Akış" }, { src: demoMarket, label: "Market" }].map(({ src, label }) => (
            <figure key={label} className="w-[min(15rem,68vw)] shrink-0 snap-center">
              <PhoneFrame><img src={src} alt={`MarkChat ${label} ekranı`} className="block aspect-[390/844] w-full object-cover" /></PhoneFrame>
              <figcaption className="mt-3 text-center text-sm font-bold text-white/70">{label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="px-5 py-12">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-white/8 bg-white/[0.03] p-6 text-center">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-300"><Sparkles className="size-4" aria-hidden="true" /> Yeni</span>
          <h2 className="mt-2 text-2xl font-black tracking-tight">Kış Koleksiyonu</h2>
          <p className="mt-1 text-sm text-white/60">Animasyonlu çerçeveler, rozetler ve profil dekorasyonları markette.</p>
          <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-9">
            {WINTER_ITEMS.map((item) => (
              <div key={item.kind + item.name} className="rounded-2xl bg-black/30 p-2">
                <ItemArt url={item.url} className="mx-auto block aspect-square w-full" />
                <p className="mt-1 truncate text-[11px] font-bold text-white/75">{item.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-10 pt-6">
        <details data-testid="user-agreement" className="group mx-auto max-w-3xl rounded-2xl border border-white/8 bg-white/[0.03] text-white/75">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold text-white [&::-webkit-details-marker]:hidden">
            Kullanıcı Sözleşmesi
            <ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="max-h-[70dvh] overflow-y-auto border-t border-white/8 px-5 py-5 text-sm leading-relaxed">
            <p className="text-center text-base font-black tracking-wide text-white">MARKCHAT</p>
            <h2 className="mt-1 text-center font-black text-white">{AGREEMENT_META.title}</h2>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="font-bold text-white/60">Sözleşme Sürümü:</dt><dd>{AGREEMENT_META.version}</dd>
              <dt className="font-bold text-white/60">Yürürlük Tarihi:</dt><dd>{AGREEMENT_META.effectiveDate}</dd>
              <dt className="font-bold text-white/60">Platform:</dt><dd>{AGREEMENT_META.platform}</dd>
              <dt className="font-bold text-white/60">Hizmet Alanı:</dt><dd>{AGREEMENT_META.serviceArea}</dd>
            </dl>
            {AGREEMENT_ARTICLES.map((article) => (
              <section key={article.title} className="mt-5">
                <h3 className="font-bold text-white">{article.title}</h3>
                {article.blocks.map((block, i) => Array.isArray(block) ? (
                  <ul key={i} className="mt-2 list-disc space-y-1 pl-5">{block.map((item) => <li key={item}>{item}</li>)}</ul>
                ) : <p key={i} className="mt-2">{block}</p>)}
              </section>
            ))}
            <p className="mt-6 font-bold text-white">{AGREEMENT_META.owner}</p>
          </div>
        </details>
        <p className="mt-8 text-center text-xs text-white/40">© MARK SOCİALS İnc, 2027</p>
      </section>
    </div>
  );
}
