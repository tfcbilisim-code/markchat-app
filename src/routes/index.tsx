import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Flame, MessageCircle, ShieldCheck, Swords, Users } from "lucide-react";

import { Logo } from "@/components/mc/logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MarkChat — Oyuncuların sosyal ağı" },
      {
        name: "description",
        content: "Oyun anlarını paylaş, takım arkadaşı bul, oyuncuları takip et ve birebir mesajlaş. Sadece gerçek oyuncular.",
      },
      { property: "og:title", content: "MarkChat — Oyuncuların sosyal ağı" },
      {
        property: "og:description",
        content: "Oyun anlarını paylaş, takım arkadaşı bul, oyuncuları takip et ve birebir mesajlaş.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: Flame,
    title: "Anlarını paylaş",
    text: "Clutch'ını, skorunu, ekran görüntünü at. Oyun etiketi ekle, beğeni ve yorum topla.",
  },
  {
    icon: Swords,
    title: "Takım arkadaşı bul",
    text: "Oyun, seviye, platform ve saat belirt. Sana uyan oyuncular ilanını görüp yazsın.",
  },
  {
    icon: Users,
    title: "Oyuncuları takip et",
    text: "Profilinde oynadığın oyunları göster, sevdiğin oyuncuları takip et, akışını kendin kur.",
  },
  {
    icon: MessageCircle,
    title: "Birebir mesajlaş",
    text: "Maç öncesi plan yap, lobi kur. Mesajların yalnızca sen ve karşındaki kişi arasında.",
  },
] as const;

const STEPS = [
  { n: "01", title: "Hesabını aç", text: "Tek dokunuşla giriş yap, saniyeler içinde içeridesin." },
  { n: "02", title: "Profilini kur", text: "Kullanıcı adını, platformunu ve favori oyunlarını seç." },
  { n: "03", title: "Sahneye çık", text: "Paylaş, ilan ver, takip et, mesajlaş." },
] as const;

function Index() {
  return (
    <div className="min-h-screen ambient-bg">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-6">
          <Logo />
          <Link
            to="/auth"
            className="rounded-full border border-primary/60 bg-background/40 px-4 py-2 text-sm font-bold text-foreground backdrop-blur-md hover:bg-primary hover:text-primary-foreground"
          >
            Giriş yap
          </Link>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -right-24 -top-32 size-[34rem] rounded-full bg-primary/30 blur-[110px] animate-ember" />
            <div className="absolute -left-32 top-40 size-[26rem] rounded-full bg-ember/25 blur-[120px]" />
            <div className="absolute bottom-0 left-1/3 size-[22rem] rounded-full bg-primary-glow/15 blur-[110px]" />
            <div className="absolute inset-x-0 bottom-0 ember-line" />
          </div>
          <div className="mx-auto max-w-6xl px-4 pb-20 pt-32 sm:px-6 sm:pb-28 sm:pt-44">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary">
              <span className="size-1.5 rounded-full bg-primary animate-ember" /> Oyuncuların sosyal ağı
            </p>
            <h1 className="mt-5 max-w-3xl text-5xl font-bold leading-[1.05] sm:text-7xl">
              Oyun bitince <span className="text-ember-gradient">sohbet başlar.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              MarkChat; oyun anlarını paylaştığın, takım arkadaşı bulduğun ve oyuncularla mesajlaştığın yer.
              Sahte hesap yok, hazır içerik yok — yalnızca gerçek oyuncular.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full bg-ember-gradient px-7 py-3.5 text-base font-bold text-primary-foreground shadow-glow transition-transform hover:scale-[1.03]"
              >
                Hemen katıl <ArrowRight className="size-5" />
              </Link>
              <a href="#ozellikler" className="rounded-full px-5 py-3.5 text-base font-semibold text-foreground hover:text-primary">
                Neler var?
              </a>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" /> Ücretsiz. İçerikleri yalnızca üyeler görür.
            </p>
          </div>
        </section>

        <section id="ozellikler" className="mx-auto max-w-6xl scroll-mt-10 px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold sm:text-4xl">Tek uygulamada dört güç</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">Oyun hayatın için ihtiyacın olan her şey, tek akışta.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="panel group relative overflow-hidden p-6">
                <div className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-primary/15 blur-3xl transition-opacity group-hover:opacity-100 sm:opacity-60" />
                <div className="relative flex size-12 items-center justify-center rounded-xl bg-ember-gradient text-primary-foreground shadow-glow">
                  <Icon className="size-6" />
                </div>
                <h3 className="relative mt-4 text-xl font-bold">{title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="panel relative overflow-hidden p-6 sm:p-10">
            <div className="pointer-events-none absolute inset-x-0 top-0 ember-line" />
            <h2 className="text-3xl font-bold">Üç adımda başla</h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.n}>
                  <span className="font-display text-5xl font-bold text-ember-gradient">{s.n}</span>
                  <h3 className="mt-2 text-lg font-bold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
            <Link
              to="/auth"
              className="mt-10 inline-flex items-center gap-2 rounded-full bg-ember-gradient px-7 py-3.5 font-bold text-primary-foreground shadow-glow"
            >
              MarkChat'e gir <ArrowRight className="size-5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <Logo />
          <p>© {new Date().getFullYear()} MarkChat. Oyuncular için, oyuncularla.</p>
        </div>
      </footer>
    </div>
  );
}
