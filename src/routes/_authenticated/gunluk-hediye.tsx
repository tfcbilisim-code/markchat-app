import { createFileRoute } from "@tanstack/react-router";

import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/gunluk-hediye")({
  head: () => pageHead("Günlük Hediye", "Her gün mantarı kır, sürpriz Markchat ödülleri kazan."),
  component: DailyGiftPage,
});

const rewards = [
  { title: "5 Jeton", chance: "Jeton", symbol: "🪙" },
  { title: "10 Jeton", chance: "Jeton", symbol: "🪙" },
  { title: "30 Jeton", chance: "Jeton", symbol: "🪙" },
  { title: "50 XP", chance: "XP", symbol: "✨" },
  { title: "100 XP", chance: "XP", symbol: "💜" },
  { title: "Rastgele Dekorasyon", chance: "Çok nadir", symbol: "👑" },
];

function DailyGiftPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex items-center gap-3">
        <SidebarIcon name="menu-gift" className="size-11" />
        <div>
          <h1 className="text-2xl font-bold">Günlük Hediye</h1>
          <p className="text-sm text-muted-foreground">Her gün bir kez mantarı kır, sürpriz ödüller kazan!</p>
        </div>
      </header>

      <section className="relative isolate overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-orange-500/20 via-card to-purple-600/20 p-5 sm:p-8">
        <div className="pointer-events-none absolute -left-20 -top-20 size-64 rounded-full bg-orange-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 size-72 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="flex min-h-[390px] flex-col items-center justify-center text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Bugünün sürprizi</p>
            <div aria-hidden="true" className="my-5 select-none text-[clamp(8rem,24vw,15rem)] leading-none drop-shadow-[0_12px_28px_rgba(249,115,22,0.35)]">🍄</div>
            <h2 className="text-xl font-bold sm:text-2xl">Mantarını kır, ödülünü keşfet!</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">Günlük hediye sistemi hazırlanıyor. Ödüller hesabına güvenli biçimde tanımlandığında mantarı kırabileceksin.</p>
            <button type="button" disabled className="mt-6 inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-10 text-lg font-extrabold text-white shadow-lg shadow-orange-500/20 opacity-60">
              <span aria-hidden="true">🔨</span> Mantarı Kır!
            </button>
            <span className="mt-3 text-xs text-muted-foreground">Günde 1 kez kullanılabilir</span>
          </div>

          <aside className="rounded-2xl border border-primary/25 bg-background/55 p-4 backdrop-blur-sm sm:p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><span aria-hidden="true">🎁</span> Kazanabileceğin Ödüller</h2>
            <ul className="space-y-2">
              {rewards.map((reward) => (
                <li key={reward.title} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/70 px-3 py-3">
                  <span className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className="text-2xl">{reward.symbol}</span>
                    <span className="truncate text-sm font-semibold">{reward.title}</span>
                  </span>
                  <span className={reward.title.includes("Dekorasyon") ? "shrink-0 rounded-full bg-purple-500/15 px-2 py-1 text-xs font-bold text-purple-400" : "shrink-0 text-sm font-semibold text-muted-foreground"}>{reward.chance}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Dekorasyon ödülleri çok nadir çıkar. Ödül oranları ve kazanım işlemi sunucu tarafında doğrulanacaktır.</p>
          </aside>
        </div>
      </section>

      <section className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="text-3xl">🗓️</span>
          <div>
            <h2 className="font-bold">Günlük Hediye</h2>
            <p className="text-sm text-muted-foreground">Her 24 saatte bir alınabilir.</p>
          </div>
        </div>
        <p className="text-sm font-semibold text-muted-foreground">Ödül sistemi etkinleştiriliyor</p>
      </section>
    </main>
  );
}
