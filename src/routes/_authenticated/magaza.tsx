import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { ItemArt, UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { buyFrame, meQuery, updateProfile, walletQuery, type Wallet } from "@/lib/data";
import { BadgeShop, BubbleShop, DecorationShop, JetonIcon, MarketCard, StickerPackArt, StickerShop } from "@/components/mc/item-shop";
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

            <div aria-label="Kış koleksiyonu ürünleri" tabIndex={0} className="mt-6 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-3 text-foreground">
              {featured.map((f) => (
                <div key={`frame-${f.id}`} className="flex w-[calc((100%_-_1.5rem)/3)] min-w-[108px] shrink-0 snap-start flex-col gap-2">
                  <span className="text-xs font-bold text-primary-foreground">Çerçeve</span>
                  <MarketCard name={f.name} picked={false} disabled={busy} price={f.price} state={me.avatar_frame === f.id ? "worn" : wallet.ownedFrames.includes(f.id) ? "owned" : "shop"} onPick={() => openFrame(f.id)} glass>
                    <UserAvatar person={{ ...me, avatar_frame: f.id }} className="size-12 ring-0" />
                  </MarketCard>
                </div>
              ))}
              {[
                { label: "Dekorasyon", section: "dekorasyonlar", items: winterDecorations, price: DECORATION_PRICE, worn: me.profile_decoration, owned: wallet.ownedDecorations },
                { label: "Rozet", section: "rozetler", items: winterBadges, price: BADGE_PRICE, worn: me.profile_badge, owned: wallet.ownedBadges },
                { label: "Sohbet balonu", section: "balonlar", items: winterBubbles, price: BUBBLE_PRICE, worn: me.chat_bubble, owned: wallet.ownedBubbles },
              ].map((group) => group.items.map((item) => (
                <div key={`${group.section}-${item.id}`} className="flex w-[calc((100%_-_1.5rem)/3)] min-w-[108px] shrink-0 snap-start flex-col gap-2">
                  <span className="text-xs font-bold text-primary-foreground">{group.label}</span>
                  <MarketCard name={item.name} picked={false} disabled={busy} price={group.price} state={group.worn === item.id ? "worn" : (group.owned ?? []).includes(item.id) ? "owned" : "shop"} onPick={() => openSection(group.section)} glass>
                    <ItemArt url={item.url} className="size-[78%]" />
                  </MarketCard>
                </div>
              )))}
              {winterPack?.stickers.map((sticker) => (
                <div key={sticker.key} className="flex w-[calc((100%_-_1.5rem)/3)] min-w-[108px] shrink-0 snap-start flex-col gap-2">
                  <span className="text-xs font-bold text-primary-foreground">Kış Paketi · Sticker</span>
                  <button type="button" onClick={() => openSection("stickerlar")} className="flex h-full flex-col items-center gap-2 rounded-xl border border-white/25 bg-black/30 p-3 text-white shadow-card backdrop-blur-md [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">
                    <img src={sticker.url} alt="" width={88} height={88} loading="lazy" className="aspect-square w-full object-contain" />
                    <span className="line-clamp-2 min-h-8 text-xs font-bold">{sticker.name}</span>
                    <span className="mt-auto text-xs text-white/80">5’li paket · {STICKER_PACK_PRICE} jeton</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <div className="relative z-20 -mt-6 space-y-6 rounded-t-3xl bg-background pt-5">
            <div className="mx-auto h-1 w-10 rounded-full bg-border" aria-hidden="true" />

            <ShelfRow title="Çerçeveler" bolum="cerceveler">
              {SHOP_FRAMES.slice(0, 8).map((f) => (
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

            <ShelfRow title="Rozetler" bolum="rozetler">
              {SHOP_BADGES.slice(0, 8).map((item) => (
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

            <ShelfRow title="Sohbet Balonları" bolum="balonlar">
              {CHAT_BUBBLES.slice(0, 8).map((item) => (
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

            <ShelfRow title="Profil Dekorasyonları" bolum="dekorasyonlar">
              {SHOP_DECORATIONS.slice(0, 8).map((item) => (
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
            <ShelfRow title="Sticker Paketleri" bolum="stickerlar">
              {STICKER_PACKS.map((pack) => (
                <div key={pack.id} className="flex w-[112px] shrink-0 snap-start">
                  <MarketCard
                    name={`${pack.name} Paketi`}
                    picked={false}
                    disabled={busy}
                    price={STICKER_PACK_PRICE}
                    state={(wallet.ownedStickerPacks ?? []).includes(pack.item) ? "owned" : "shop"}
                    onPick={() => openSection("stickerlar")}
                  >
                    <StickerPackArt pack={pack} />
                  </MarketCard>
                </div>
              ))}
            </ShelfRow>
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
