import { useQuery } from "@tanstack/react-query";
import { Images, Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { presetAvatarsQuery } from "@/lib/data";
import { PRESET_AVATAR_GROUPS, type PresetAvatarGroup } from "@/lib/preset-avatars";
import { cn } from "@/lib/utils";

/** Lets a player choose one of the ready-made profile photos instead of uploading their own. */
export function AvatarPicker({ current, disabled, onPick }: { current: string | null; disabled?: boolean; onPick: (path: string) => void }) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<PresetAvatarGroup>("anime");
  const photos = useQuery({ ...presetAvatarsQuery(group), enabled: open });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="secondary" size="sm" className="rounded-full" disabled={disabled}><Images />Hazır resim seç</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Hazır profil resmi seç</DialogTitle>
          <DialogDescription>Beğendiğin resme dokun; profil resmin hemen değişir.</DialogDescription>
        </DialogHeader>
        <div role="group" aria-label="Resim türleri" className="flex flex-wrap gap-2">
          {PRESET_AVATAR_GROUPS.map((g) => (
            <Button key={g.id} type="button" size="sm" variant={g.id === group ? "default" : "secondary"} className="rounded-full" aria-pressed={g.id === group} onClick={() => setGroup(g.id)}>
              {g.label}
            </Button>
          ))}
        </div>
        {photos.isPending ? (
          <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Resimler yükleniyor…</p>
        ) : photos.isError ? (
          <p role="alert" className="py-10 text-center text-sm text-muted-foreground">Resimler yüklenemedi. Biraz sonra tekrar dene.</p>
        ) : (
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {photos.data.map((photo, i) => (
              <li key={photo.path}>
                <button
                  type="button"
                  aria-label={`Hazır resim ${i + 1}`}
                  aria-pressed={photo.path === current}
                  className={cn("block aspect-square w-full overflow-hidden rounded-full border-2 border-transparent bg-secondary", photo.path === current && "border-primary")}
                  onClick={() => {
                    onPick(photo.path);
                    setOpen(false);
                  }}
                >
                  <img src={photo.url} alt="" loading="lazy" width={160} height={160} className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
