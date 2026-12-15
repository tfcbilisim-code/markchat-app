import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Check, Gift, Loader2, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { Button } from "@/components/ui/button";
import { buyFrame, claimDailyJetons, dailyJetonQuery, meQuery, updateProfile, walletQuery, type Wallet } from "@/lib/data";
import { dailyRewardState } from "@/lib/daily-jetons";
import { BadgeShop, BubbleShop, DecorationShop, JetonIcon, MarketCard } from "@/components/mc/item-shop";
import { MARKET_GRID } from "@/lib/market";
import { canAfford, frameById, priceLabel, SHOP_FRAMES } from "@/lib/frames";
import { cn } from "@/lib/utils";

const SECTIONS = [["cerceveler", "Çerçeveler"], ["rozetler", "Rozetler"], ["balonlar", "Sohbet balonları"], ["dekorasyonlar", "Profil dekorasyonları"]] as const;

export const Route = createFileRoute("/_authenticated/magaza")({
  validateSearch: (search: Record<string, unknown>): { bolum?: string } => (typeof search["bolum"] === "string" ? { bolum: search["bolum"] } : {}),
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await Promise.all([
      context.queryClient.ensureQueryData(walletQuery(me.id)),
      context.queryClient.ensureQueryData(dailyJetonQuery(me.id)),
    ]);
  },
  head: () => ({ meta: [
    { title: "Market — MarkChat" },
    { name: "description", content: "Jeton bakiyeni görüntüle; çerçeve, rozet, sohbet balonu ve profil dekorasyonu satın al." },
    { property: "og:title", content: "Market — MarkChat" },
    { property: "og:description", content: "MarkChat jetonlarınla çerçeve, rozet, sohbet balonu ve profil dekorasyonlarını keşfet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: FrameShop,
});

function FrameShop() {
  const me = useMe();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  const { data: daily } = useSuspenseQuery(dailyJetonQuery(me.id));
  const [now, setNow] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const { bolum } = Route.useSearch();
  const section = SECTIONS.find(([key]) => key === bolum)?.[0] ?? "cerceveler";
  const [collection, setCollection] = useState(false);
  const selected = frameById(picked);
  const owned = selected ? wallet.ownedFrames.includes(selected.id) : false;
  const balance = Math.max(0, wallet.balance);
  const refreshProfile = () => Promise.all(
    ["me", "profile", "profile-by-id", "posts", "comments", "players", "conversations"].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ),
  );
  const equip = useMutation({
    mutationFn: (frame: number | null) => updateProfile(me.id, { avatar_frame: frame }),
    onSuccess: async () => { toast.success("Çerçeven güncellendi"); await refreshProfile(); },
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
  const claim = useMutation({
    mutationFn: claimDailyJetons,
    onSuccess: async (result) => {
      queryClient.setQueryData<Wallet>(walletQuery(me.id).queryKey, (current) => ({
        ...current,
        balance: result.balance,
        ownedFrames: current?.ownedFrames ?? [],
      }));
      await queryClient.invalidateQueries({ queryKey: ["daily-jeton"] });
      if (result.claimed) toast.success(`${result.reward} jeton kazandın`);
      else toast.info("Günlük ödülünü zaten aldın");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Günlük ödül alınamadı"),
  });
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const dailyState = now === null ? null : dailyRewardState(daily.nextClaimAt, now);
  const busy = buy.isPending || equip.isPending || claim.isPending;
  const frames = collection ? SHOP_FRAMES.filter((f) => wallet.ownedFrames.includes(f.id)) : SHOP_FRAMES;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Geri" className="size-10 [&_svg]:size-6" onClick={() => router.history.back()}><ArrowLeft /></Button>
        <h1 className="truncate text-xl font-extrabold">Market</h1>
        <div aria-label="Jeton bakiyesi" aria-live="polite" className="flex items-center gap-2 rounded-md bg-card pl-2.5 shadow-tile">
          <JetonIcon className="size-6" /><span className="font-extrabold tabular-nums">{balance.toLocaleString("tr-TR")}<span className="sr-only"> jeton</span></span>
          <a href="#gunluk-odul" aria-label="Jeton kazan" className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground"><Plus className="size-5" strokeWidth={3} /></a>
        </div>
      </header>

      <nav aria-label="Market bölümü" className="-mx-4 flex gap-6 overflow-x-auto border-b border-border px-4 lg:mx-0 lg:px-0">
        {SECTIONS.map(([key, label]) => (
          <Link key={key} to="/magaza" search={{ bolum: key }} replace aria-current={section === key ? "page" : undefined}
            className={cn("shrink-0 whitespace-nowrap border-b-2 py-3 text-sm font-extrabold uppercase", section === key ? "border-primary text-primary" : "border-transparent text-muted-foreground")}>{label}</Link>
        ))}
      </nav>

      <section id="gunluk-odul" aria-label="Günlük jeton ödülü" className="flex scroll-mt-24 flex-wrap items-center gap-4 rounded-lg border border-primary/40 bg-card p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"><SidebarIcon name="gift" className="size-9" /></span>
        <div className="min-w-40 flex-1">
          <h2 className="font-bold">Günlük ödül · {daily.reward} jeton</h2>
          <p className="mt-1 text-sm text-muted-foreground">Her 24 saatte bir ödülünü buradan alabilirsin.</p>
        </div>
        <Button disabled={busy || !dailyState?.ready} onClick={() => claim.mutate()} className="font-bold">
          {claim.isPending ? <Loader2 className="animate-spin" /> : <Gift />}
          {dailyState?.ready ? `${daily.reward} jetonu al` : dailyState ? `${dailyState.hours} sa ${dailyState.minutes} dk sonra` : "Ödül kontrol ediliyor"}
        </Button>
      </section>

      {section === "rozetler" ? <BadgeShop /> : section === "balonlar" ? <BubbleShop /> : section === "dekorasyonlar" ? <DecorationShop /> : <>
      <h2 className="text-center text-xl font-extrabold">Çerçeveler</h2>
      <div className="flex items-center justify-center gap-1" role="group" aria-label="Mağaza görünümü">
        <Button variant={collection ? "ghost" : "secondary"} aria-pressed={!collection} onClick={() => setCollection(false)}>Tüm çerçeveler</Button>
        <Button variant={collection ? "secondary" : "ghost"} aria-pressed={collection} onClick={() => setCollection(true)}>Koleksiyonum · {wallet.ownedFrames.length}</Button>
      </div>

      {!collection ? <section aria-label="Ücretsiz profil çerçeveleri" className="rounded-lg border border-primary/40 bg-primary/10 p-4"><h2 className="font-bold">5 ücretsiz profil çerçevesi</h2><p className="mt-1 text-sm text-muted-foreground">Beyaz, Turuncu, Mavi, Mor ve Kırmızı Halka en başta. Birini seçip Ücretsiz al’a dokun; jeton harcamadan profiline tak.</p></section> : null}

      {selected ? (
        <section aria-label="Seçilen çerçeve" className="flex flex-wrap items-center gap-5 border-b border-border px-3 pb-6 pt-4">
          <span style={MARKET_GRID} className="flex size-36 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border"><UserAvatar person={{ ...me, avatar_frame: selected.id }} className="size-14 ring-0" /></span>
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="text-lg font-bold">{selected.name}</h3>
            <p className="text-sm text-muted-foreground">{owned ? (me.avatar_frame === selected.id ? "Takılı" : "Koleksiyonunda") : priceLabel(selected)}</p>
            <Button disabled={busy || (owned ? me.avatar_frame === selected.id : !canAfford(selected, balance))} onClick={() => owned ? equip.mutate(selected.id) : buy.mutate(selected.id)}>
              {busy ? <Loader2 className="animate-spin" /> : owned ? <Check /> : <JetonIcon />}
              {owned ? "Çerçeveyi tak" : selected.price === 0 ? "Ücretsiz al" : "Satın al"}
            </Button>
            {!owned && !canAfford(selected, balance) ? <p className="text-xs text-muted-foreground">{selected.price - balance} jeton daha gerekli</p> : null}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {frames.map((f) => (
          <MarketCard key={f.id} name={f.name} picked={picked === f.id} disabled={busy} price={f.price} state={me.avatar_frame === f.id ? "worn" : wallet.ownedFrames.includes(f.id) ? "owned" : "shop"} onPick={() => setPicked(f.id)}>
            <UserAvatar person={{ ...me, avatar_frame: f.id }} className="size-12 ring-0" />
          </MarketCard>
        ))}
      </div>
      {collection && frames.length === 0 ? <p className="py-8 text-center text-muted-foreground">Henüz çerçeven yok.</p> : null}
      {me.avatar_frame !== null ? <Button variant="secondary" disabled={busy} onClick={() => equip.mutate(null)}>Çerçeveyi çıkar</Button> : null}
      </>}
    </div>
  );
}