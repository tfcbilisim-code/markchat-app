import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useState } from "react";
import { JetonIcon } from "@/components/mc/item-shop";
import { ProfilePet } from "@/components/mc/profile-pet";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { walletQuery } from "@/lib/data";
import { PETS } from "@/lib/pets";
import { STICKER_PACK_PRICE, STICKER_PACKS, type PackSticker } from "@/lib/sticker-packs";
import { cn } from "@/lib/utils";

const TABS = [...STICKER_PACKS.map((p) => ({ id: p.id, name: p.name })), { id: "evcil", name: "Evcil Hayvanlar" }];

/** Sticker drawer for direct messages: the Market sticker packs first (usable once bought), then the pet stickers. */
export function StickerPicker({ disabled, onPack, onPet }: { disabled?: boolean; onPack: (sticker: PackSticker) => void; onPet: (id: number, name: string) => void }) {
  const me = useMe();
  const wallet = useQuery({ ...walletQuery(me.id), enabled: Boolean(me.id) });
  const owned = wallet.data?.ownedStickerPacks ?? [];
  const [tab, setTab] = useState("kis");
  const pack = STICKER_PACKS.find((p) => p.id === tab);
  const locked = pack ? !owned.includes(pack.item) : false;
  return (
    <div className="border-b border-border">
      <div role="tablist" aria-label="Sticker paketleri" className="flex gap-1.5 overflow-x-auto px-2 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => {
          const p = STICKER_PACKS.find((x) => x.id === t.id);
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold", tab === t.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}
            >
              {p ? <img src={p.stickers[0]?.url} alt="" className="size-5" /> : <ProfilePet id={PETS[0]?.id ?? 1} className="size-5" />}
              {t.name}
              {p && wallet.isSuccess && !owned.includes(p.item) ? <Lock className="size-3" aria-label="Kilitli" /> : null}
            </button>
          );
        })}
      </div>
      {pack && locked ? (
        <div role="tabpanel" className="space-y-3 p-3">
          <div className="grid grid-cols-5 gap-1 opacity-50 grayscale" aria-hidden="true">
            {pack.stickers.map((s) => (
              <img key={s.key} src={s.url} alt="" loading="lazy" className="mx-auto size-14 object-contain" />
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {wallet.isPending ? "Paketlerin yükleniyor…" : wallet.isError ? "Paketlerin yüklenemedi." : `${pack.name} paketi Market'te ${STICKER_PACK_PRICE} jeton.`}
            </p>
            {wallet.isError ? (
              <Button size="sm" variant="secondary" onClick={() => wallet.refetch()}>Tekrar dene</Button>
            ) : (
              <Button size="sm" asChild disabled={wallet.isPending}>
                <Link to="/magaza" search={{ bolum: "stickerlar" }}>
                  <JetonIcon />
                  Market'te al
                </Link>
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div role="tabpanel" className="grid max-h-52 grid-cols-5 gap-1 overflow-y-auto p-2 sm:grid-cols-7">
          {pack
            ? pack.stickers.map((s) => (
                <Button key={s.key} variant="ghost" className="h-16 p-1" title={s.name} aria-label={`Sticker ${s.name}`} disabled={disabled} onClick={() => onPack(s)}>
                  <img src={s.url} alt="" loading="lazy" className="size-14 object-contain" />
                </Button>
              ))
            : PETS.map((pet) => (
                <Button key={pet.id} variant="ghost" className="h-16" aria-label={`Sticker ${pet.name}`} disabled={disabled} onClick={() => onPet(pet.id, pet.name)}>
                  <ProfilePet id={pet.id} className="size-12" />
                </Button>
              ))}
        </div>
      )}
    </div>
  );
}
