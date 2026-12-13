import { createFileRoute } from "@tanstack/react-router";
import { Clapperboard, FolderOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { VideoEditor, type EditorSource } from "@/components/mc/video-editor";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/editor")({
  head: () => pageHead("Editör", "Cihazındaki bir videoyu kes, hızlandır, filtre ve yazı ekle."),
  component: EditorPage,
});

function EditorPage() {
  const [picked, setPicked] = useState<EditorSource | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><Clapperboard className="size-7" /></span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Editör</h1>
          <p className="text-sm text-muted-foreground">Videonu kes, hızlandır, filtre ve yazı ekle. Video yalnızca senin cihazında kalır.</p>
        </div>
      </header>
      <section aria-labelledby="duzenle-baslik" className="panel space-y-4 p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <h2 id="duzenle-baslik" className="text-lg font-bold">Video düzenle</h2>
            <p className="text-sm text-muted-foreground">{picked ? <span className="block truncate">{picked.name}</span> : "Galerinden bir video seçerek başla."}</p>
          </div>
          <Button variant={picked ? "secondary" : "default"} onClick={() => file.current?.click()}><FolderOpen />Video seç</Button>
          <input
            ref={file}
            type="file"
            accept="video/*"
            className="sr-only"
            tabIndex={-1}
            aria-label="Cihazdan video seç"
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = "";
              if (!chosen) return;
              if (!chosen.type.startsWith("video/")) return void toast.error("Lütfen bir video dosyası seç");
              setPicked({ url: URL.createObjectURL(chosen), name: chosen.name });
            }}
          />
        </div>
        {picked ? <VideoEditor key={picked.url} source={picked} /> : null}
      </section>
    </div>
  );
}
