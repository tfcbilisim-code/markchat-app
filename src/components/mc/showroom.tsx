import { Apple, ArrowRight, ChevronDown, Download, Gamepad2, MessageCircle, Sparkles, Store, Users } from "lucide-react";
import { useEffect, useState } from "react";

import demoFeed from "@/assets/showroom/demo-akis.jpg";
import demoMarket from "@/assets/showroom/demo-market.jpg";
import amongUs from "@/assets/games/logo-among-us.png.asset.json";
import brawlStars from "@/assets/games/logo-brawl-stars.png.asset.json";
import clashOfClans from "@/assets/games/logo-clash-of-clans.png.asset.json";
import clashRoyale from "@/assets/games/logo-clash-royale.png.asset.json";
import cs2 from "@/assets/games/logo-cs2.png.asset.json";
import gachaLife from "@/assets/games/logo-gacha-life.png.asset.json";
import lol from "@/assets/games/logo-lol.png.asset.json";
import minecraft from "@/assets/games/logo-minecraft.png.asset.json";
import mobileLegends from "@/assets/games/logo-mobile-legends.png.asset.json";
import pubgMobile from "@/assets/games/logo-pubg-mobile.png.asset.json";
import roblox from "@/assets/games/logo-roblox.png.asset.json";
import valorant from "@/assets/games/logo-valorant.png.asset.json";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DECORATIONS } from "@/lib/decorations";
import { FRAMES } from "@/lib/frames";
import { SHOP_BADGES } from "@/lib/shop-items";
import { useI18n } from "@/lib/i18n";
import { agreementFor } from "@/lib/user-agreement";

import { IosInstallSteps } from "./apk-download";
import { Logo } from "./logo";
import { LanguagePicker } from "./language-picker";
import { ItemArt } from "./user-avatar";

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

/** Loads at once (no lazy loading) and retries a failed picture twice, so logos never stay blank while scrolling. */
function RetryImg({ src, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const [attempt, setAttempt] = useState(0);
  const url = attempt === 0 ? src : `${src}${src.includes("?") ? "&" : "?"}r=${attempt}`;
  return <img {...props} src={url} loading="eager" decoding="async" draggable={false} onError={() => setAttempt((n) => (n < 2 ? n + 1 : n))} />;
}

function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[2.4rem] border border-white/10 bg-[#1b1c22] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.55)] ${className}`}>
      <div className="relative overflow-hidden rounded-[2rem] bg-[#14151B]">{children}</div>
    </div>
  );
}

/** Scattered logos: [logo, left %, top %, size rem, tilt deg, float delay s]. */
const SCATTERED_GAMES: [{ url: string }, number, number, number, number, number][] = [
  [minecraft, 2, 2, 5, -10, 0],
  [roblox, 38, 0, 4.2, 8, 1.1],
  [valorant, 76, 4, 4.6, -6, 0.5],
  [brawlStars, 20, 22, 3.6, 12, 1.8],
  [gachaLife, 58, 20, 3.4, 14, 2.4],
  [lol, 84, 27, 3.6, 10, 0.9],
  [amongUs, 0, 63, 4.4, -14, 1.4],
  [clashRoyale, 30, 68, 4, 6, 2.1],
  [pubgMobile, 60, 63, 4.2, -8, 0.2],
  [cs2, 84, 70, 3.8, -12, 1.6],
  [mobileLegends, 12, 84, 3.6, 9, 0.7],
  [clashOfClans, 48, 85, 3.6, -5, 1.3],
];

/** Game logos scattered around a central "enjoy the games" title. */
function GamesCloud() {
  return (
    <div data-testid="games-cloud" className="relative mx-auto h-[26rem] w-full max-w-xl sm:h-[30rem]">
      {SCATTERED_GAMES.map(([logo, left, top, size, tilt, delay]) => (
        <span key={logo.url} className="absolute" style={{ left: `${left}%`, top: `${top}%`, width: `${size}rem`, rotate: `${tilt}deg` }}>
          <RetryImg src={logo.url} alt="" aria-hidden="true"
            className="showroom-float block aspect-square w-full rounded-2xl object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.5)]"
            style={{ animationDelay: `${delay}s` }} />
        </span>
      ))}
      <h2 className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-4xl font-black leading-[1.05] tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)] sm:text-6xl">
        OYUNLARIN TADINI ÇIKAR!
      </h2>
    </div>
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

/** Slogan background: soft orange waves that fade into the app grey below. */
function OrangeWaves() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" viewBox="0 0 400 800" preserveAspectRatio="none">
      <defs>
        <linearGradient id="showroom-wave" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
        <filter id="showroom-wave-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <g filter="url(#showroom-wave-soft)">
        <path fill="url(#showroom-wave)" opacity="0.2" d="M-20 140 C 70 80, 160 200, 250 140 S 370 80, 420 130 L 420 -20 L -20 -20 Z" />
        <path fill="url(#showroom-wave)" opacity="0.1" d="M-20 250 C 80 190, 170 310, 260 250 S 380 200, 420 240 L 420 330 C 330 290, 240 380, 150 330 S 30 300, -20 340 Z"  />
        <path fill="url(#showroom-wave)" opacity="0.12" d="M-20 470 C 90 410, 180 530, 270 470 S 380 420, 420 460 L 420 560 C 320 520, 230 610, 140 560 S 30 530, -20 570 Z"  />
        <path fill="url(#showroom-wave)" opacity="0.18" d="M-20 680 C 70 630, 170 740, 250 680 S 370 620, 420 670 L 420 820 L -20 820 Z"  />
      </g>
      <path className="showroom-wave" fill="none" stroke="#fb923c" strokeOpacity="0.3" strokeWidth="1.5" vectorEffect="non-scaling-stroke" d="M0 190 C 90 130, 170 250, 260 190 S 360 140, 400 180" />
      <path className="showroom-wave" fill="none" stroke="#fb923c" strokeOpacity="0.22" strokeWidth="1.5" vectorEffect="non-scaling-stroke" d="M0 400 C 100 340, 180 460, 270 400 S 370 350, 400 390" />
      <path className="showroom-wave" fill="none" stroke="#fb923c" strokeOpacity="0.2" strokeWidth="1.5" vectorEffect="non-scaling-stroke" d="M0 620 C 90 570, 180 680, 260 620 S 370 570, 400 610" />
    </svg>
  );
}

/** Web showroom shown before the web app: what MarkChat is, demo screens and install choices. */
export function Showroom({ onContinue }: { onContinue: () => void }) {
  const apkHref = useApkHref();
  const { locale } = useI18n();
  const agreement = agreementFor(locale);
  return (
    <div data-testid="showroom" className="relative isolate min-h-dvh overflow-x-hidden bg-background text-white">
      <header className="app-safe-top sticky top-0 z-20 border-b border-white/5 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Logo className="w-[130px]" />
          <div className="flex items-center gap-2">
            <LanguagePicker id="showroom-dil" className="h-9 w-auto min-w-0 gap-1.5 rounded-xl border border-white/12 bg-transparent px-3 text-sm font-bold text-white/85" />
            <button type="button" onClick={onContinue} className="whitespace-nowrap rounded-xl border border-white/12 px-3 py-1.5 text-sm font-bold text-white/85">Web’de aç</button>
          </div>
        </div>
      </header>

      <section className="relative isolate px-5 pb-16 pt-12 text-center">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[46rem] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_3rem,#000_70%,transparent)]"><OrangeWaves /></div>
        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/10 px-4 py-1.5 text-sm font-semibold text-orange-300">
            <span className="size-2 animate-pulse rounded-full bg-red-500" /> Oyuncular şu an çevrimiçi
          </span>
          <h1 className="mt-6 text-[2.2rem] font-black leading-[1.05] tracking-tight sm:text-6xl">
            Sohbet et, paylaş,<br />
            <span className="text-orange-500">birlikte oyna.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">
            MarkChat oyuncuların sosyal ağı. Gönderi paylaş, oyun odası açıp takımını topla, topluluklara katıl ve profilini kış koleksiyonuyla süsle.
          </p>
          <div className="mt-8"><InstallButtons apkHref={apkHref} onContinue={onContinue} /></div>
        </div>
        <div className="relative mt-14"><GamesCloud /></div>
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
              <PhoneFrame><RetryImg src={src} alt={`MarkChat ${label} ekranı`} className="block aspect-[390/844] w-full object-cover" /></PhoneFrame>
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
          <div translate="no" lang={locale} className="max-h-[70dvh] overflow-y-auto border-t border-white/8 px-5 py-5 text-sm leading-relaxed">
            <p className="text-center text-base font-black tracking-wide text-white">MARKCHAT</p>
            <h2 className="mt-1 text-center font-black text-white">{agreement.meta.title}</h2>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="font-bold text-white/60">{agreement.meta.labels.version}</dt><dd>{agreement.meta.version}</dd>
              <dt className="font-bold text-white/60">{agreement.meta.labels.effectiveDate}</dt><dd>{agreement.meta.effectiveDate}</dd>
              <dt className="font-bold text-white/60">{agreement.meta.labels.platform}</dt><dd>{agreement.meta.platform}</dd>
              <dt className="font-bold text-white/60">{agreement.meta.labels.serviceArea}</dt><dd>{agreement.meta.serviceArea}</dd>
            </dl>
            {agreement.articles.map((article) => (
              <section key={article.title} className="mt-5">
                <h3 className="font-bold text-white">{article.title}</h3>
                {article.blocks.map((block, i) => Array.isArray(block) ? (
                  <ul key={i} className="mt-2 list-disc space-y-1 pl-5">{block.map((item) => <li key={item}>{item}</li>)}</ul>
                ) : <p key={i} className="mt-2">{block}</p>)}
              </section>
            ))}
            <p className="mt-6 font-bold text-white">{agreement.meta.owner}</p>
          </div>
        </details>
        <p className="mt-8 text-center text-xs text-white/40">© MARK SOCİALS İnc, 2027</p>
      </section>
    </div>
  );
}
