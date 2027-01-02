import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { buyDecoration, buyItem, updateProfile, walletQuery } from "@/lib/data";
import { DECORATION_PRICE, SHOP_DECORATIONS } from "@/lib/decorations";
import { BADGE_PRICE, BUBBLE_PRICE, CHAT_BUBBLES, SHOP_BADGES } from "@/lib/shop-items";
import { STICKER_PACK_PRICE, STICKER_PACKS, type StickerPack } from "@/lib/sticker-packs";
import { cn } from "@/lib/utils";

import { BubbleBox } from "./chat-bubble";
import { SidebarIcon } from "./sidebar-icon";
import { useMe } from "./use-me";
import { ItemArt } from "./user-avatar";

type Item = { id: number; name: string; url: string };

/** The jeton coin, sized like the text beside it. */
export function JetonIcon({ className }: { className?: string }) {
  return <SidebarIcon name="coin" className={cn("size-[1.15em]", className)} />;
}

/** One market item: artwork on a flat card surface, balanced two-line name, and price/status aligned at the bottom. */
export function MarketCard({ name, picked, disabled, state, price, onPick, children, glass }: { name: string; picked: boolean; disabled: boolean; state: "worn" | "owned" | "shop"; price: number; onPick: () => void; children: ReactNode; /** Frosted see-through card for artwork backgrounds. */ glass?: boolean }) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={picked}
      disabled={disabled}
      onClick={onPick}
      data-testid="market-card"
      className={cn(
        "flex h-full w-full min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border px-2 pb-3 pt-2 text-center shadow-tile disabled:opacity-60",
        glass ? "bg-black/30 text-white backdrop-blur-md [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]" : "bg-card text-foreground",
        picked ? "border-primary" : glass ? "border-white/25" : "border-border",
      )}
    >
      <span className="flex aspect-square w-full shrink-0 items-center justify-center overflow-hidden">{children}</span>
      <span className="flex min-h-[2.4rem] w-full items-center justify-center">
        <span className="line-clamp-2 w-full break-words text-xs font-extrabold leading-tight">{name}</span>
      </span>
      <span className="mt-auto flex h-5 items-center justify-center">
        {state === "shop" ? (
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-nav-profile">
            <JetonIcon />
            {price === 0 ? "Ücretsiz" : <>{price.toLocaleString("tr-TR")}<span className="sr-only"> jeton</span></>}
          </span>
        ) : (
          <span className="inline-flex h-5 items-center gap-1 rounded-full bg-secondary px-2.5 text-xs font-bold text-primary">
            <Check className="size-3.5" aria-hidden="true" />
            {state === "worn" ? "Takılı" : "Sende"}
          </span>
        )}
      </span>
    </button>
  );
}

type ShopProps = {
  label: string;
  /** Centred heading above the grid. */
  title: string;
  /** Shown on the take-off button, e.g. "Rozeti çıkar". */
  removeLabel: string;
  note?: string;
  items: Item[];
  price: number;
  owned: number[];
  equipped: number | null;
  buy: (id: number) => Promise<number>;
  equip: (id: number | null) => Promise<void>;
  preview?: (item: Item) => ReactNode;
};

/** One market tab for fixed-price items that are bought with jetons and then worn. */
function ItemShop({ label, title, removeLabel, note, items, price, owned, equipped, buy, equip, preview }: ShopProps) {
  const me = useMe();
  const client = useQueryClient();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  const [picked, setPicked] = useState<number | null>(null);
  const selected = items.find((p) => p.id === picked);
  const mine = selected ? owned.includes(selected.id) : false;
  const balance = Math.max(0, wallet.balance);
  const refresh = () => Promise.all(["wallet", "me", "profile", "community-messages", "profile-by-id", "worn-badges"].map((key) => client.invalidateQueries({ queryKey: [key] })));
  const wear = useMutation({
    mutationFn: equip,
    onSuccess: async () => {
      toast.success("Profilin güncellendi");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const purchase = useMutation({
    mutationFn: buy,
    onSuccess: async (_, id) => {
      await refresh();
      try {
        await equip(id);
        await refresh();
        toast.success("Satın alındı ve takıldı");
      } catch {
        toast.error("Satın alındı; profil düzenleme ekranından takabilirsin");
      }
    },
    onError: (e) => toast.error(e.message),
  });
  const busy = purchase.isPending || wear.isPending;
  return (
    <section aria-label={label} className="space-y-5">
      <h2 className="text-center text-xl font-extrabold">{title}</h2>
      {note ? <p className="text-center text-sm text-muted-foreground">{note}</p> : null}
      {selected ? (
        <div className="flex flex-wrap items-center gap-4 border-b border-border pb-5">
          <span className="flex h-28 min-w-28 shrink-0 items-center justify-center rounded-xl border border-border bg-card px-3">
            {preview ? preview(selected) : <ItemArt url={selected.url} className="size-24" />}
          </span>
          <div className="min-w-0">
            <h3 className="font-bold">{selected.name}</h3>
            <p className="mb-3 text-sm text-muted-foreground">{mine ? (equipped === selected.id ? "Takılı" : "Sende") : `${price} jeton`}</p>
            <Button disabled={busy || (mine ? equipped === selected.id : balance < price)} onClick={() => (mine ? wear.mutate(selected.id) : purchase.mutate(selected.id))}>
              {busy ? <Loader2 className="animate-spin" /> : mine ? <Check /> : <JetonIcon />}
              {mine ? "Tak" : "Satın al"}
            </Button>
            {!mine && balance < price ? <p className="mt-2 text-xs text-muted-foreground">{price - balance} jeton daha gerekli</p> : null}
          </div>
        </div>
      ) : null}
      <div className="grid grid-cols-3 items-stretch gap-2.5 sm:grid-cols-4">
        {items.map((p) => (
          <MarketCard key={p.id} name={p.name} picked={picked === p.id} disabled={busy} price={price} state={equipped === p.id ? "worn" : owned.includes(p.id) ? "owned" : "shop"} onPick={() => setPicked(p.id)}>
            <ItemArt url={p.url} className="size-[80%]" />
          </MarketCard>
        ))}
      </div>
      {equipped !== null ? <Button variant="secondary" disabled={busy} onClick={() => wear.mutate(null)}>{removeLabel}</Button> : null}
    </section>
  );
}

export function BadgeShop() {
  const me = useMe();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  return (
    <ItemShop label="Rozet marketi" title="Rozetler" removeLabel="Rozeti çıkar" note="Taktığın rozet profilinde adının yanında görünür." items={SHOP_BADGES} price={BADGE_PRICE} owned={wallet.ownedBadges ?? []} equipped={me.profile_badge} buy={(id) => buyItem("badge", id)} equip={(id) => updateProfile(me.id, { profile_badge: id })} />
  );
}

export function BubbleShop() {
  const me = useMe();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  return (
    <ItemShop
      label="Sohbet balonu marketi"
      title="Sohbet balonları"
      removeLabel="Balonu çıkar"
      note="Taktığın balonu birebir mesajlarda, gruplarda ve topluluk sohbetlerinde herkes görür."
      items={CHAT_BUBBLES}
      price={BUBBLE_PRICE}
      owned={wallet.ownedBubbles ?? []}
      equipped={me.chat_bubble}
      buy={(id) => buyItem("bubble", id)}
      equip={(id) => updateProfile(me.id, { chat_bubble: id })}
      preview={(item) => <BubbleBox bubbleId={item.id}>Merhaba!</BubbleBox>}
    />
  );
}

export function DecorationShop() {
  const me = useMe();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  return (
    <ItemShop label="Dekorasyon marketi" title="Profil dekorasyonları" removeLabel="Dekorasyonu çıkar" note="Dekorasyon profil fotoğrafının sağ üst köşesinde, çerçeven varsa çerçevenin üstünde durur." items={SHOP_DECORATIONS} price={DECORATION_PRICE} owned={wallet.ownedDecorations ?? []} equipped={me.profile_decoration} buy={buyDecoration} equip={(id) => updateProfile(me.id, { profile_decoration: id })} />
  );
}

/** Market tab for the message sticker packs: each pack holds five stickers and is bought once. */
export function StickerShop() {
  const me = useMe();
  const client = useQueryClient();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  const owned = wallet.ownedStickerPacks ?? [];
  const [picked, setPicked] = useState<number | null>(null);
  const selected = STICKER_PACKS.find((p) => p.item === picked);
  const mine = selected ? owned.includes(selected.item) : false;
  const balance = Math.max(0, wallet.balance);
  const purchase = useMutation({
    mutationFn: (item: number) => buyItem("sticker", item),
    onSuccess: () => toast.success("Sticker paketi alındı; mesajlarda kullanabilirsin"),
    onError: (e) => toast.error(e.message),
    onSettled: () => client.invalidateQueries({ queryKey: ["wallet"] }),
  });
  return (
    <section aria-label="Sticker marketi" className="space-y-5">
      <h2 className="text-center text-xl font-extrabold">Sticker Paketleri</h2>
      <p className="text-center text-sm text-muted-foreground">Her pakette 5 sticker var. Aldığın paketleri birebir mesajlarda gönderebilirsin.</p>
      {selected ? (
        <div className="space-y-4 border-b border-border pb-5">
          <div className="grid grid-cols-5 gap-2 rounded-xl border border-border bg-card p-3">
            {selected.stickers.map((s) => (
              <img key={s.key} src={s.url} alt={s.name} title={s.name} className="mx-auto aspect-square w-full max-w-20 object-contain" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0">
              <h3 className="font-bold">{selected.name} Paketi</h3>
              <p className="text-sm text-muted-foreground">{mine ? "Sende" : `${STICKER_PACK_PRICE} jeton · 5 sticker`}</p>
            </div>
            {mine ? null : (
              <Button disabled={purchase.isPending || balance < STICKER_PACK_PRICE} onClick={() => purchase.mutate(selected.item)}>
                {purchase.isPending ? <Loader2 className="animate-spin" /> : <JetonIcon />}
                Satın al
              </Button>
            )}
          </div>
          {!mine && balance < STICKER_PACK_PRICE ? <p className="text-xs text-muted-foreground">{STICKER_PACK_PRICE - balance} jeton daha gerekli</p> : null}
        </div>
      ) : null}
      <div className="grid grid-cols-3 items-stretch gap-2.5 sm:grid-cols-4">
        {STICKER_PACKS.map((p) => (
          <MarketCard key={p.id} name={`${p.name} Paketi`} picked={picked === p.item} disabled={purchase.isPending} price={STICKER_PACK_PRICE} state={owned.includes(p.item) ? "owned" : "shop"} onPick={() => setPicked(p.item)}>
            <StickerPackArt pack={p} />
          </MarketCard>
        ))}
      </div>
    </section>
  );
}

/** Pack cover: the first four stickers in a 2×2 grid. */
export function StickerPackArt({ pack }: { pack: StickerPack }) {
  return (
    <span className="grid size-[86%] grid-cols-2 gap-0.5">
      {pack.stickers.slice(0, 4).map((s) => (
        <img key={s.key} src={s.url} alt="" loading="lazy" className="size-full object-contain" />
      ))}
    </span>
  );
}
