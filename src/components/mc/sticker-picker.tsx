import { useState } from "react";
import { ProfilePet } from "@/components/mc/profile-pet";
import { Button } from "@/components/ui/button";
import { PETS } from "@/lib/pets";
import { STICKER_PACKS, type PackSticker } from "@/lib/sticker-packs";
import { cn } from "@/lib/utils";

const TABS = [...STICKER_PACKS.map((p) => ({ id: p.id, name: p.name })), { id: "evcil", name: "Evcil Hayvanlar" }];

/** Sticker drawer for direct messages: the built-in packs first, then the pet stickers. */
export function StickerPicker({ disabled, onPack, onPet }: { disabled?: boolean; onPack: (sticker: PackSticker) => void; onPet: (id: number, name: string) => void }) {
  const [tab, setTab] = useState("kis");
  const pack = STICKER_PACKS.find((p) => p.id === tab);
  return (
    <div className="border-b border-border">
      <div role="tablist" aria-label="Sticker paketleri" className="flex gap-1.5 overflow-x-auto px-2 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold", tab === t.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}
          >
            {t.id === "evcil" ? <ProfilePet id={PETS[0]?.id ?? 1} className="size-5" /> : <img src={STICKER_PACKS.find((p) => p.id === t.id)?.stickers[0]?.url} alt="" className="size-5" />}
            {t.name}
          </button>
        ))}
      </div>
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
    </div>
  );
}
