import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Coins, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { MediaImage } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { buyNft, createNft, deleteNft, meQuery, myNftsQuery, nftMarketQuery, setNftPrice, walletQuery, type NftView } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { NFT_CREATE_PRICE, nftBuyProblem, nftCreateProblem, nftPriceProblem } from "@/lib/nfts";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "pazar", label: "Pazar" },
  { key: "benim", label: "NFT'lerim" },
  { key: "olustur", label: "Oluştur" },
] as const;

export const Route = createFileRoute("/_authenticated/nft")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => {
    const tab = search["tab"];
    return typeof tab === "string" && tab ? { tab } : {};
  },
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(walletQuery(me.id));
  },
  head: () => pageHead("NFT Pazarı", "Kendi NFT'ni oluştur, jetonla sat ve diğer oyuncuların NFT'lerini satın al."),
  component: NftPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const INPUT = "h-11 w-full rounded-xl border border-input bg-secondary px-3 text-base outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

function useRefreshNfts() {
  const queryClient = useQueryClient();
  return () => Promise.all([queryClient.invalidateQueries({ queryKey: ["nfts"] }), invalidateActivityRewards(queryClient)]);
}

function NftPage() {
  const me = useMe();
  const { tab } = Route.useSearch();
  const active = TABS.find((t) => t.key === tab)?.key ?? "pazar";
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  const balance = Math.max(0, wallet.balance);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SidebarIcon name="menu-nft" className="size-11" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">NFT Pazarı</h1>
            <p className="text-sm text-muted-foreground">Oluştur, sat, topla.</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-bold">
          <Coins className="size-4 text-primary" aria-hidden="true" /> {balance} jeton
        </span>
      </header>

      <div className="panel flex overflow-hidden" role="tablist" aria-label="NFT bölümleri">
        {TABS.map((t) => (
          <Link
            key={t.key}
            to="/nft"
            search={{ tab: t.key }}
            role="tab"
            aria-selected={active === t.key}
            className={cn("flex-1 py-3 text-center text-sm font-bold", active === t.key ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {active === "pazar" ? <Market balance={balance} /> : active === "benim" ? <Mine /> : <Create balance={balance} />}
    </div>
  );
}

function NftImage({ nft }: { nft: NftView }) {
  return <MediaImage path={nft.imagePath} alt={nft.name} className="aspect-square w-full object-cover" />;
}

function Market({ balance }: { balance: number }) {
  const me = useMe();
  const refresh = useRefreshNfts();
  const market = useQuery(nftMarketQuery);
  const buy = useMutation({
    mutationFn: buyNft,
    onSuccess: async (left) => {
      toast.success(`NFT artık senin. Kalan bakiye: ${left} jeton`);
      await refresh();
    },
    onError: async (e) => {
      toast.error(e instanceof Error ? e.message : "NFT satın alınamadı");
      await refresh();
    },
  });
  if (market.isPending) return <ListSkeleton />;
  if (market.isError) return <LoadError onRetry={() => void market.refetch()} />;
  if (market.data.length === 0) {
    return (
      <div className="panel px-6 py-12 text-center">
        <p className="text-lg font-bold">Pazarda henüz NFT yok</p>
        <p className="mt-2 text-sm text-muted-foreground">İlk NFT'yi sen oluştur ve satışa koy.</p>
        <Button asChild className="mt-5 rounded-full"><Link to="/nft" search={{ tab: "olustur" }}>NFT oluştur</Link></Button>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {market.data.map((nft) => {
        const problem = nftBuyProblem(nft.price, nft.owner.id, me.id, balance);
        const mine = nft.owner.id === me.id;
        return (
          <li key={nft.id} className="panel flex min-w-0 flex-col overflow-hidden">
            <NftImage nft={nft} />
            <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
              <h2 className="truncate font-bold">{nft.name}</h2>
              <Link to="/u/$username" params={{ username: nft.owner.username }} className="truncate text-xs text-muted-foreground hover:text-primary">
                Satan: @{nft.owner.username}
              </Link>
              {nft.description ? <p className="line-clamp-2 break-words text-xs text-muted-foreground">{nft.description}</p> : null}
              <p className="mt-auto pt-2 text-sm font-bold text-primary">{nft.price} jeton</p>
              {mine ? (
                <p className="text-xs font-semibold text-muted-foreground">Senin ilanın</p>
              ) : (
                <>
                  <Button size="sm" className="rounded-full font-bold" disabled={problem !== null || buy.isPending} onClick={() => buy.mutate(nft.id)}>
                    {buy.isPending && buy.variables === nft.id ? <Loader2 className="animate-spin" /> : null}
                    Satın al
                  </Button>
                  {problem ? <p className="text-xs text-muted-foreground">{problem}</p> : null}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function MineCard({ nft }: { nft: NftView }) {
  const me = useMe();
  const refresh = useRefreshNfts();
  const [price, setPrice] = useState("");
  const amount = Number(price);
  const problem = price === "" ? "Bir fiyat yaz" : nftPriceProblem(amount);
  const list = useMutation({
    mutationFn: (next: number | null) => setNftPrice(nft.id, next),
    onSuccess: async (_, next) => {
      toast.success(next === null ? "NFT satıştan kaldırıldı" : "NFT satışa çıktı");
      setPrice("");
      await refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Fiyat kaydedilemedi"),
  });
  const remove = useMutation({
    mutationFn: () => deleteNft(me.id, nft),
    onSuccess: async () => {
      toast.success("NFT silindi");
      await refresh();
    },
    onError: () => toast.error("NFT silinemedi"),
  });
  const [confirming, setConfirming] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!problem) list.mutate(amount);
  }
  return (
    <li className="panel flex min-w-0 flex-col overflow-hidden">
      <NftImage nft={nft} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3">
        <h2 className="truncate font-bold">{nft.name}</h2>
        {nft.creator && nft.creator.id !== nft.owner.id ? <p className="truncate text-xs text-muted-foreground">Oluşturan: @{nft.creator.username}</p> : null}
        {nft.price !== null ? (
          <>
            <p className="text-sm font-bold text-primary">Satışta · {nft.price} jeton</p>
            <Button size="sm" variant="secondary" className="rounded-full" disabled={list.isPending} onClick={() => list.mutate(null)}>Satıştan kaldır</Button>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-2">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Fiyat (jeton)"
              aria-label={`${nft.name} satış fiyatı`}
              className={cn(INPUT, "h-10")}
            />
            <Button type="submit" size="sm" className="w-full rounded-full font-bold" disabled={problem !== null || list.isPending}>Satışa koy</Button>
          </form>
        )}
        {confirming ? (
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="destructive" className="rounded-full" disabled={remove.isPending} onClick={() => remove.mutate()}>Evet, sil</Button>
            <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setConfirming(false)}>Vazgeç</Button>
          </div>
        ) : (
          <Button size="sm" variant="ghost" className="mt-auto rounded-full text-muted-foreground" onClick={() => setConfirming(true)}>
            <Trash2 /> Sil
          </Button>
        )}
      </div>
    </li>
  );
}

function Mine() {
  const me = useMe();
  const mine = useQuery(myNftsQuery(me.id));
  if (mine.isPending) return <ListSkeleton />;
  if (mine.isError) return <LoadError onRetry={() => void mine.refetch()} />;
  return (
    <div className="space-y-4">
      {mine.data.length === 0 ? (
        <div className="panel px-6 py-12 text-center">
          <p className="text-lg font-bold">Henüz NFT'n yok</p>
          <p className="mt-2 text-sm text-muted-foreground">Kendi NFT'ni oluşturabilir ya da pazardan satın alabilirsin.</p>
          <Button asChild className="mt-5 rounded-full"><Link to="/nft" search={{ tab: "olustur" }}>NFT oluştur</Link></Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {mine.data.map((nft) => <MineCard key={nft.id} nft={nft} />)}
        </ul>
      )}
      <Link to="/koleksiyon" className="block text-center text-sm font-semibold text-primary">Çerçeve, pet ve dekorasyon koleksiyonum</Link>
    </div>
  );
}

function Create({ balance }: { balance: number }) {
  const me = useMe();
  const navigate = Route.useNavigate();
  const refresh = useRefreshNfts();
  const fileInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const problem = nftCreateProblem(name, file !== null, balance);
  const create = useMutation({
    mutationFn: () => {
      if (!file) throw new Error("Bir görsel seç");
      return createNft(me.id, { name: name.trim(), description: description.trim(), file });
    },
    onSuccess: async () => {
      toast.success(`NFT oluşturuldu, ${NFT_CREATE_PRICE} jeton harcandı`);
      await refresh();
      await navigate({ to: "/nft", search: { tab: "benim" } });
    },
    onError: async (e) => {
      toast.error(e instanceof Error ? e.message : "NFT oluşturulamadı");
      await refresh();
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!problem && !create.isPending) create.mutate();
  }
  return (
    <form onSubmit={submit} className="panel space-y-4 p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">
        Bir NFT oluşturmak <strong className="text-foreground">{NFT_CREATE_PRICE} jeton</strong>. Oluşturduktan sonra "NFT'lerim" bölümünden istediğin fiyata satışa koyabilirsin.
      </p>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="NFT görseli"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className="flex aspect-square w-full max-w-64 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-secondary text-muted-foreground hover:border-primary"
      >
        {preview ? (
          <img src={preview} alt="Seçilen NFT görseli" className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-sm font-semibold"><ImagePlus className="size-8 text-primary" aria-hidden="true" /> Görsel seç</span>
        )}
      </button>
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">NFT adı</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Örn. Kor Ejder" className={INPUT} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">Açıklama (isteğe bağlı)</span>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={3} className={cn(INPUT, "h-auto py-2")} />
      </label>
      <Button type="submit" className="w-full rounded-full font-bold" disabled={problem !== null || create.isPending}>
        {create.isPending ? <Loader2 className="animate-spin" /> : null}
        {NFT_CREATE_PRICE} jetona oluştur
      </Button>
      {problem ? <p role="status" className="text-center text-sm text-muted-foreground">{problem}</p> : null}
    </form>
  );
}
