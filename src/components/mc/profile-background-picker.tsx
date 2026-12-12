import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { updateProfile, uploadImage } from "@/lib/data";
import { PROFILE_BACKGROUNDS } from "@/lib/profile-backgrounds";
import { cn } from "@/lib/utils";
import { useMediaUrl } from "./user-avatar";

export function ProfileBackgroundPicker({ userId, field, current, title, description }: {
  userId: string;
  field: "cover_url" | "about_background_url";
  current: string | null;
  title: string;
  description: string;
}) {
  const [selected, setSelected] = useState(current);
  const fileInput = useRef<HTMLInputElement>(null);
  const url = useMediaUrl(selected);
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (value: File | string | null) => {
      const ref = value instanceof File ? await uploadImage(userId, value) : value;
      await updateProfile(userId, { [field]: ref });
      return ref;
    },
    onSuccess: async (ref) => {
      setSelected(ref);
      toast.success(`${title} ${ref ? "güncellendi" : "kaldırıldı"}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["me"] }),
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
      ]);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Arka plan kaydedilemedi"),
  });

  return <section aria-label={title} className="space-y-3">
    <div>
      <h2 className="text-sm font-bold">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
    <div className="relative aspect-[5/2] overflow-hidden rounded-xl border border-border bg-secondary">
      {url ? <img src={url} alt={`${title} önizlemesi`} width={900} height={400} loading="lazy" className="size-full object-cover" /> : <span className="flex size-full items-center justify-center text-sm text-muted-foreground">Arka plan seçilmedi</span>}
    </div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {PROFILE_BACKGROUNDS.map((picture) => <button key={picture.ref} type="button" aria-label={picture.name} aria-pressed={selected === picture.ref} disabled={save.isPending} onClick={() => save.mutate(picture.ref)} className={cn("overflow-hidden rounded-xl border-2 text-left disabled:opacity-50", selected === picture.ref ? "border-primary" : "border-transparent")}>
        <img src={picture.url} alt="" width={900} height={400} loading="lazy" className="aspect-[5/2] w-full object-cover" />
        <span className="block bg-secondary px-2 py-1.5 text-xs font-semibold">{picture.name}</span>
      </button>)}
    </div>
    <input ref={fileInput} type="file" accept="image/*" className="sr-only" aria-label={`${title} yükle`} onChange={(event) => {
      const file = event.target.files?.[0];
      if (file) save.mutate(file);
      event.target.value = "";
    }} />
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="secondary" size="sm" disabled={save.isPending} onClick={() => fileInput.current?.click()}>
        {save.isPending ? <Loader2 className="animate-spin" /> : <ImagePlus />} Kendi resmini yükle
      </Button>
      {selected ? <Button type="button" variant="ghost" size="sm" disabled={save.isPending} onClick={() => save.mutate(null)}><Trash2 /> Kaldır</Button> : null}
    </div>
    <p className="text-xs text-muted-foreground">Seçimin hemen kaydedilir. Yüklenen resimler en fazla 5 MB olabilir.</p>
  </section>;
}