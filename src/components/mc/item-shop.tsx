import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Coins, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { buyDecoration, buyItem, updateProfile, walletQuery } from "@/lib/data";
import { DECORATION_PRICE, DECORATIONS } from "@/lib/decorations";
import { MARKET_GRID } from "@/lib/market";
import { BADGE_PRICE, BUBBLE_PRICE, CHAT_BUBBLES, SHOP_BADGES } from "@/lib/shop-items";
import { cn } from "@/lib/utils";

import { BubbleBox } from "./chat-bubble";
import { useMe } from "./use-me";

type Item = { id: number; name: string; url: string };

type ShopProps = {
  label: string;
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
function ItemShop({ label, removeLabel, note, items, price, owned, equipped, buy, equip, preview }: ShopProps) {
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
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      {selected ? (
        <div className="flex flex-wrap items-center gap-4 border-b border-border pb-5">
          <span style={MARKET_GRID} className="flex h-28 min-w-28 shrink-0 items-center justify-center rounded-lg border border-border px-3">
            {preview ? preview(selected) : <img src={selected.url} alt={selected.name} className="size-24 object-contain" />}
          </span>
          <div className="min-w-0">
            <h2 className="font-bold">{selected.name}</h2>
            <p className="mb-3 text-sm text-muted-foreground">{mine ? (equipped === selected.id ? "Takılı" : "Sende") : `${price} jeton`}</p>
            <Button disabled={busy || (mine ? equipped === selected.id : balance < price)} onClick={() => (mine ? wear.mutate(selected.id) : purchase.mutate(selected.id))}>
              {busy ? <Loader2 className="animate-spin" /> : mine ? <Check /> : <Coins />}
              {mine ? "Tak" : "Satın al"}
            </Button>
            {!mine && balance < price ? <p className="mt-2 text-xs text-muted-foreground">{price - balance} jeton daha gerekli</p> : null}
          </div>
        </div>
      ) : null}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {items.map((p) => (
          <Button
            key={p.id}
            variant="ghost"
            aria-label={p.name}
            aria-pressed={picked === p.id}
            disabled={busy}
            onClick={() => setPicked(p.id)}
            className={cn("h-auto min-w-0 flex-col gap-2 rounded-lg border p-1.5", picked === p.id ? "border-primary bg-primary/10" : "border-border bg-card")}
          >
            <span style={MARKET_GRID} className="flex aspect-square w-full items-center justify-center rounded-md">
              <img src={p.url} alt="" loading="lazy" className="size-[88%] object-contain" />
            </span>
            <span className="w-full whitespace-normal text-center text-xs">{p.name}</span>
            <span className="text-xs text-primary">{equipped === p.id ? "Takılı" : owned.includes(p.id) ? "Sende" : `${price} jeton`}</span>
          </Button>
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
    <ItemShop label="Rozet marketi" removeLabel="Rozeti çıkar" note="Taktığın rozet profilinde adının yanında görünür." items={SHOP_BADGES} price={BADGE_PRICE} owned={wallet.ownedBadges ?? []} equipped={me.profile_badge} buy={(id) => buyItem("badge", id)} equip={(id) => updateProfile(me.id, { profile_badge: id })} />
  );
}

export function BubbleShop() {
  const me = useMe();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  return (
    <ItemShop
      label="Sohbet balonu marketi"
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
    <ItemShop label="Dekorasyon marketi" removeLabel="Dekorasyonu çıkar" note="Dekorasyon profil fotoğrafının sağ üst köşesinde, çerçeven varsa çerçevenin üstünde durur." items={DECORATIONS} price={DECORATION_PRICE} owned={wallet.ownedDecorations ?? []} equipped={me.profile_decoration} buy={buyDecoration} equip={(id) => updateProfile(me.id, { profile_decoration: id })} />
  );
}
