import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { ItemArt, UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { buyFrame, meQuery, updateProfile, walletQuery, type Wallet } from "@/lib/data";
import { BadgeShop, BubbleShop, DecorationShop, JetonIcon, MarketCard, StickerShop } from "@/components/mc/item-shop";
import winterScene from "@/assets/winter/kis-gecesi.jpg";
import { DECORATION_PRICE, SHOP_DECORATIONS } from "@/lib/decorations";
import { canAfford, frameById, priceLabel, SHOP_FRAMES, FEATURED_WINTER_FRAMES } from "@/lib/frames";
import { BADGE_PRICE, BUBBLE_PRICE, CHAT_BUBBLES, SHOP_BADGES } from "@/lib/shop-items";
import { STICKER_PACK_PRICE, STICKER_PACKS } from "@/lib/sticker-packs";
import { cn } from "@/lib/utils";

const SECTIONS = [
  ["vitrin", "Öne Çıkanlar"],
  ["cerceveler", "Çerçeveler"],
  ["rozetler", "Rozetler"],
  ["balonlar", "Balonlar"],
  ["dekorasyonlar", "Dekorasyonlar"],
  ["stickerlar", "Stickerlar"],
] as const;

export const Route = createFileRoute("/_authenticated/magaza")({
  validateSearch: (search: Record<string, unknown>): { bolum?: string } =>
    typeof search["bolum"] === "string" ? { bolum: search["bolum"] } : {},
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(walletQuery(me.id));
  },
  head: () => ({
    meta: [
      { title: "Market — MarkChat" },
      { name: "description", content: "Jeton bakiyeni görüntüle; çerçeve, rozet, sohbet balonu, profil dekorasyonu ve sticker paketi satın al." },
      { property: "og:title", content: "Market — MarkChat" },
      { property: "og:description", content: "MarkChat jetonlarınla çerçeve, rozet, sohbet balonu ve profil dekorasyonlarını keşfet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FrameShop,
});

function ShelfRow({ title, bolum, children }: { title: string; bolum: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-4">
        <h2 className="text-base font-extrabold text-foreground">{title}</h2>
        <Link to="/magaza" search={{ bolum }} replace className="text-xs font-bold text-muted-foreground hover:text-primary">
          Tümünü gör
        </Link>
      </div>
      <div className="relative flex items-stretch snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">{children}</div>
    </section>
  );
}

function FrameShop() {
  const me = useMe();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  const [picked, setPicked] = useState<number | null>(null);
  const { bolum } = Route.useSearch();
  const section = SECTIONS.find(([key]) => key === bolum)?.[0] ?? "vitrin";
  const [collection, setCollection] = useState(false);

  const selected = frameById(picked);
  const owned = selected ? wallet.ownedFrames.includes(selected.id) : false;
  const balance = Math.max(0, wallet.balance);

  const refreshProfile = () =>
    Promise.all(
      ["me", "profile", "profile-by-id", "posts", "comments", "players", "conversations"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );

  const equip = useMutation({
    mutationFn: (frame: number | null) => updateProfile(me.id, { avatar_frame: frame }),
    onSuccess: async () => {
      toast.success("Çerçeven güncellendi");
      await refreshProfile();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Çerçeve takılamadı"),
  });

  const buy = useMutation({
    mutationFn: buyFrame,
    onSuccess: async (remaining, id) => {
      queryClient.setQueryData<Wallet>(walletQuery(me.id).queryKey, (current) => ({
        ...current,
        balance: remaining,
        ownedFrames: [...new Set([...(current?.ownedFrames ?? []), id])],
      }));
      toast.success("Çerçeve satın alındı");
      try {
        await updateProfile(me.id, { avatar_frame: id });
        await refreshProfile();
      } catch {
        toast.error("Satın alma tamamlandı; çerçeveni koleksiyonundan takabilirsin.");
      }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Satın alma tamamlanamadı"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["wallet"] }),
  });

  const busy = buy.isPending || equip.isPending;
  const frames = collection ? SHOP_FRAMES.filter((f) => wallet.ownedFrames.includes(f.id)) : SHOP_FRAMES;
  const featured = FEATURED_WINTER_FRAMES;
  const winterBadges = SHOP_BADGES.filter((item) => [4, 5, 6].includes(item.id));
  const winterBubbles = CHAT_BUBBLES.filter((item) => [4, 5, 6].includes(item.id));
  const winterDecorations = SHOP_DECORATIONS.filter((item) => [27, 28, 29].includes(item.id));
  const winterPack = STICKER_PACKS.find((pack) => pack.id === "kis");

  const openFrame = (id: number) => {
    setCollection(false);
    setPicked(id);
    router.navigate({ to: "/magaza", search: { bolum: "cerceveler" }, replace: true });
  };

  const openSection = (target: string) => {
    router.navigate({ to: "/magaza", search: { bolum: target }, replace: true });
  };

  return (
    <div className="mx-auto max-w-3xl pb-8">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 pb-2">
        <Button variant="ghost" size="icon" aria-label="Geri" className="size-10 [&_svg]:size-6" onClick={() => router.history.back()}>
          <ArrowLeft />
        </Button>
        <h1 className="truncate text-center text-lg font-extrabold tracking-wide uppercase">Market</h1>
        <div aria-label="Jeton bakiyesi" aria-live="polite" className="flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 shadow-tile">
          <JetonIcon className="size-5" />
          <span className="text-sm font-extrabold tabular-nums">
            {balance.toLocaleString("tr-TR")}
            <span className="sr-only"> jeton</span>
          </span>
        </div>
      </header>

      <nav aria-label="Market bölümü" className="-mx-4 flex gap-5 overflow-x-auto border-b border-border px-4 lg:mx-0 lg:px-0">
        {SECTIONS.map(([key, label]) => (
          <Link
            key={key}
            to="/magaza"
            search={{ bolum: key }}
            replace
            aria-current={section === key ? "page" : undefined}
            className={cn(
              "shrink-0 whitespace-nowrap border-b-2 py-3 text-sm font-extrabold",
              section === key ? "border-primary text-primary" : "border-transparent text-muted-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {section === "vitrin" ? (
        <div className="-mx-4 mt-3 lg:mx-0">
          <section
            aria-label="Öne çıkan ürünler"
            className="relative isolate overflow-hidden px-4 pb-12 pt-6 text-center text-primary-foreground lg:rounded-t-2xl"
          >
            <img src={winterScene} alt="" width={1536} height={1024} fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-background/40" />
            <p className="text-xs font-extrabold tracking-[0.18em] uppercase opacity-90">MarkChat Market</p>
            <h2 className="mt-1 text-xl font-black tracking-wide uppercase">Kış Koleksiyonu</h2>

            <div className="mx-auto mt-6 grid max-w-md grid-cols-3 items-end gap-2.5">
              {featured.map((f, index) => {
                const center = index === 1;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => openFrame(f.id)}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-xl bg-background text-foreground shadow-card transition-transform active:scale-95",
                      center ? "z-10 -mb-2 scale-105" : "opacity-95",
                    )}
                  >
                    <span className={cn("flex w-full items-center justify-center bg-card p-2", center ? "aspect-square" : "aspect-[4/3]")}>
                      <UserAvatar person={{ ...me, avatar_frame: f.id }} className={cn("ring-0", center ? "size-12" : "size-10")} />
                    </span>
                    <span className="flex flex-col items-center gap-0.5 bg-dialog-surface px-1.5 py-2 text-dialog-ink">
                      <span className="w-full truncate text-xs font-extrabold">{f.name}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-black text-primary">
                        <JetonIcon className="size-3.5" />
                        {f.price === 0 ? "Ücretsiz" : f.price.toLocaleString("tr-TR")}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="relative z-20 -mt-6 space-y-6 rounded-t-3xl bg-background pt-5">
            <div className="mx-auto h-1 w-10 rounded-full bg-border" aria-hidden="true" />

            <ShelfRow title="Kış Çerçeveleri" bolum="cerceveler">
              {featured.map((f) => (
                <div key={f.id} className="flex w-[112px] shrink-0 snap-start">
                  <MarketCard
                    name={f.name}
                    picked={false}
                    disabled={busy}
                    price={f.price}
                    state={me.avatar_frame === f.id ? "worn" : wallet.ownedFrames.includes(f.id) ? "owned" : "shop"}
                    onPick={() => openFrame(f.id)}
                  >
                    <UserAvatar person={{ ...me, avatar_frame: f.id }} className="size-12 ring-0" />
                  </MarketCard>
                </div>
              ))}
            </ShelfRow>

            <ShelfRow title="Kış Rozetleri" bolum="rozetler">
              {winterBadges.map((item) => (
                <div key={item.id} className="flex w-[112px] shrink-0 snap-start">
                  <MarketCard
                    name={item.name}
                    picked={false}
                    disabled={busy}
                    price={BADGE_PRICE}
                    state={me.profile_badge === item.id ? "worn" : (wallet.ownedBadges ?? []).includes(item.id) ? "owned" : "shop"}
                    onPick={() => openSection("rozetler")}
                  >
                    <ItemArt url={item.url} className="size-[78%]" />
                  </MarketCard>
                </div>
              ))}
            </ShelfRow>

            <ShelfRow title="Kış Sohbet Balonları" bolum="balonlar">
              {winterBubbles.map((item) => (
                <div key={item.id} className="flex w-[112px] shrink-0 snap-start">
                  <MarketCard
                    name={item.name}
                    picked={false}
                    disabled={busy}
                    price={BUBBLE_PRICE}
                    state={me.chat_bubble === item.id ? "worn" : (wallet.ownedBubbles ?? []).includes(item.id) ? "owned" : "shop"}
                    onPick={() => openSection("balonlar")}
                  >
                    <ItemArt url={item.url} className="size-[78%]" />
                  </MarketCard>
                </div>
              ))}
            </ShelfRow>

            <ShelfRow title="Kış Dekorasyonları" bolum="dekorasyonlar">
              {winterDecorations.map((item) => (
                <div key={item.id} className="flex w-[112px] shrink-0 snap-start">
                  <MarketCard
                    name={item.name}
                    picked={false}
                    disabled={busy}
                    price={DECORATION_PRICE}
                    state={me.profile_decoration === item.id ? "worn" : (wallet.ownedDecorations ?? []).includes(item.id) ? "owned" : "shop"}
                    onPick={() => openSection("dekorasyonlar")}
                  >
                    <ItemArt url={item.url} className="size-[78%]" />
                  </MarketCard>
                </div>
              ))}
            </ShelfRow>
            <ShelfRow title="Kış Stickerları · 5 sticker" bolum="stickerlar">
              {winterPack?.stickers.map((sticker) => (
                <button key={sticker.key} type="button" onClick={() => openSection("stickerlar")} className="flex w-[112px] shrink-0 snap-start flex-col items-center gap-2 rounded-xl border border-border bg-card p-3 shadow-card transition-transform active:scale-95">
                  <img src={sticker.url} alt="" width={88} height={88} loading="lazy" className="aspect-square w-full object-contain" />
                  <span className="line-clamp-2 min-h-8 text-center text-xs font-bold">{sticker.name}</span>
                </button>
              ))}
            </ShelfRow>
            <p className="px-4 text-xs text-muted-foreground">Beş sticker birlikte Kış Paketi’nde · {STICKER_PACK_PRICE} jeton</p>
          </div>
        </div>
      ) : section === "rozetler" ? (
        <div className="pt-5">
          <BadgeShop />
        </div>
      ) : section === "balonlar" ? (
        <div className="pt-5">
          <BubbleShop />
        </div>
      ) : section === "dekorasyonlar" ? (
        <div className="pt-5">
          <DecorationShop />
        </div>
      ) : section === "stickerlar" ? (
        <div className="pt-5">
          <StickerShop />
        </div>
      ) : (
        <div className="space-y-5 pt-5">
          <h2 className="text-center text-xl font-extrabold">Çerçeveler</h2>
          <div className="flex items-center justify-center gap-1" role="group" aria-label="Mağaza görünümü">
            <Button variant={collection ? "ghost" : "secondary"} aria-pressed={!collection} onClick={() => setCollection(false)}>
              Tüm çerçeveler
            </Button>
            <Button variant={collection ? "secondary" : "ghost"} aria-pressed={collection} onClick={() => setCollection(true)}>
              Koleksiyonum · {wallet.ownedFrames.length}
            </Button>
          </div>

          {selected ? (
            <section aria-label="Seçilen çerçeve" className="flex flex-wrap items-center gap-5 border-b border-border px-3 pb-6 pt-4">
              <span className="flex size-36 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card">
                <UserAvatar person={{ ...me, avatar_frame: selected.id }} className="size-14 ring-0" />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="text-lg font-bold">{selected.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {owned ? (me.avatar_frame === selected.id ? "Takılı" : "Koleksiyonunda") : priceLabel(selected)}
                </p>
                <Button
                  disabled={busy || (owned ? me.avatar_frame === selected.id : !canAfford(selected, balance))}
                  onClick={() => (owned ? equip.mutate(selected.id) : buy.mutate(selected.id))}
                >
                  {busy ? <Loader2 className="animate-spin" /> : owned ? <Check /> : <JetonIcon />}
                  {owned ? "Çerçeveyi tak" : selected.price === 0 ? "Ücretsiz al" : "Satın al"}
                </Button>
                {!owned && !canAfford(selected, balance) ? (
                  <p className="text-xs text-muted-foreground">{selected.price - balance} jeton daha gerekli</p>
                ) : null}
              </div>
            </section>
          ) : null}

          <div className="grid grid-cols-3 items-stretch gap-2.5 sm:grid-cols-4">
            {frames.map((f) => (
              <MarketCard
                key={f.id}
                name={f.name}
                picked={picked === f.id}
                disabled={busy}
                price={f.price}
                state={me.avatar_frame === f.id ? "worn" : wallet.ownedFrames.includes(f.id) ? "owned" : "shop"}
                onPick={() => setPicked(f.id)}
              >
                <UserAvatar person={{ ...me, avatar_frame: f.id }} className="size-12 ring-0" />
              </MarketCard>
            ))}
          </div>
          {collection && frames.length === 0 ? <p className="py-8 text-center text-muted-foreground">Henüz çerçeven yok.</p> : null}
          {me.avatar_frame !== null ? (
            <Button variant="secondary" disabled={busy} onClick={() => equip.mutate(null)}>
              Çerçeveyi çıkar
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
