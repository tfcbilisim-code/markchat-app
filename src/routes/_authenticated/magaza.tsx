import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Coins, Gift, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { Button } from "@/components/ui/button";
import { buyFrame, claimDailyJetons, dailyJetonQuery, meQuery, updateProfile, walletQuery, type Wallet } from "@/lib/data";
import { dailyRewardState } from "@/lib/daily-jetons";
import { PETS } from "@/lib/pets";
import { PetShop } from "@/components/mc/pet-shop";
import { canAfford, frameById, FRAMES } from "@/lib/frames";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/magaza")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await Promise.all([
      context.queryClient.ensureQueryData(walletQuery(me.id)),
      context.queryClient.ensureQueryData(dailyJetonQuery(me.id)),
    ]);
  },
  head: () => ({ meta: [
    { title: "Market — MarkChat" },
    { name: "description", content: "Jeton bakiyeni görüntüle, profil çerçevelerini satın al ve koleksiyonunu düzenle." },
    { property: "og:title", content: "Market — MarkChat" },
    { property: "og:description", content: "MarkChat jetonlarınla profil çerçevelerini keşfet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: FrameShop,
});

function FrameShop() {
  const me = useMe();
  const queryClient = useQueryClient();
  const { data: wallet, isFetching, refetch } = useSuspenseQuery(walletQuery(me.id));
  const { data: daily } = useSuspenseQuery(dailyJetonQuery(me.id));
  const [now, setNow] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [section, setSection] = useState<"frames" | "pets">("frames");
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
        balance: remaining,
        ownedFrames: [...new Set([...(current?.ownedFrames ?? []), id])],
        ownedPets: current?.ownedPets ?? [],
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
        balance: result.balance,
        ownedFrames: current?.ownedFrames ?? [],
        ownedPets: current?.ownedPets ?? [],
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
  const frames = collection ? FRAMES.filter((f) => wallet.ownedFrames.includes(f.id)) : FRAMES;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Market</h1>
        <div aria-label="Jeton bakiyesi" aria-live="polite" className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
          <SidebarIcon name="coin" className="size-7" /><span className="font-bold tabular-nums">{balance.toLocaleString("tr-TR")} jeton</span>
          <Button variant="ghost" size="icon" aria-label="Bakiyeyi yenile" title="Bakiyeyi yenile" disabled={isFetching || busy} onClick={() => void refetch()} className="size-7">
            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </header>

      <section aria-label="Günlük jeton ödülü" className="flex flex-wrap items-center gap-4 rounded-lg border border-primary/40 bg-card p-4">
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

      <div className="flex gap-2" role="group" aria-label="Market bölümü">
        <Button variant={section === "frames" ? "secondary" : "ghost"} onClick={() => setSection("frames")}><SidebarIcon name="frame" className="size-6" />Çerçeveler</Button>
        <Button variant={section === "pets" ? "secondary" : "ghost"} onClick={() => setSection("pets")}><SidebarIcon name="pet" className="size-6" />Profil petleri</Button>
      </div>
      {section === "pets" ? <PetShop /> : <>
      <div className="flex items-center gap-1 border-b border-border pb-3" role="group" aria-label="Mağaza görünümü">
        <Button variant={collection ? "ghost" : "secondary"} aria-pressed={!collection} onClick={() => setCollection(false)}>Tüm çerçeveler</Button>
        <Button variant={collection ? "secondary" : "ghost"} aria-pressed={collection} onClick={() => setCollection(true)}>Koleksiyonum · {wallet.ownedFrames.length}</Button>
      </div>

      {selected ? (
        <section aria-label="Seçilen çerçeve" className="flex flex-wrap items-center gap-5 border-b border-border px-3 pb-6 pt-4">
          <UserAvatar person={{ ...me, avatar_frame: selected.id }} className="mx-6 my-5 size-16 ring-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="text-lg font-bold">{selected.name}</h2>
            <p className="text-sm text-muted-foreground">{owned ? (me.avatar_frame === selected.id ? "Takılı" : "Koleksiyonunda") : `${selected.price} jeton`}</p>
            <Button disabled={busy || (owned ? me.avatar_frame === selected.id : !canAfford(selected, balance))} onClick={() => owned ? equip.mutate(selected.id) : buy.mutate(selected.id)}>
              {busy ? <Loader2 className="animate-spin" /> : owned ? <Check /> : <Coins />}
              {owned ? "Çerçeveyi tak" : "Satın al"}
            </Button>
            {!owned && !canAfford(selected, balance) ? <p className="text-xs text-muted-foreground">{selected.price - balance} jeton daha gerekli</p> : null}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {frames.map((f) => {
          const mine = wallet.ownedFrames.includes(f.id);
          const active = me.avatar_frame === f.id;
          return (
            <Button key={f.id} variant="ghost" aria-label={f.name} aria-pressed={picked === f.id} disabled={busy} onClick={() => setPicked(f.id)} className={cn("h-auto min-h-56 min-w-0 flex-col gap-3 overflow-visible rounded-lg border bg-card px-3 pb-4 pt-12", picked === f.id ? "border-primary bg-primary/10" : "border-border")}>
              <UserAvatar person={{ ...me, avatar_frame: f.id }} className="size-12 ring-0" />
              <span className="mt-9 max-w-full whitespace-normal text-center text-sm font-semibold">{f.name}</span>
              <span className={cn("inline-flex items-center gap-1 text-xs tabular-nums", mine ? "text-primary" : "text-muted-foreground")}>
                {mine ? <Check className="size-3.5" /> : <Coins className="size-3.5" />}{active ? "Takılı" : mine ? "Sende" : `${f.price} jeton`}
              </span>
            </Button>
          );
        })}
      </div>
      {collection && frames.length === 0 ? <p className="py-8 text-center text-muted-foreground">Henüz çerçeven yok.</p> : null}
      {me.avatar_frame !== null ? <Button variant="secondary" disabled={busy} onClick={() => equip.mutate(null)}>Çerçeveyi çıkar</Button> : null}
      </>}
    </div>
  );
}