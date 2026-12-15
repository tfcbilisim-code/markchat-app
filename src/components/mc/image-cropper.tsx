import { ImagePlus, Loader2, RotateCw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { clampCrop, cropOutputSize, cropScale, MAX_ZOOM, MIN_ZOOM, type CropView, type Size } from "@/lib/crop";
import { cn } from "@/lib/utils";

const START: CropView = { zoom: 1, x: 0, y: 0, turns: 0 };

function paint(canvas: HTMLCanvasElement, image: HTMLImageElement, frame: Size, view: CropView, ratio: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scale = cropScale({ width: image.naturalWidth, height: image.naturalHeight }, frame, view) * ratio;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2 + view.x * ratio, canvas.height / 2 + view.y * ratio);
  ctx.rotate((view.turns * Math.PI) / 2);
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
}

/** Crop, zoom and turn a chosen picture inside a fixed frame before it is uploaded. */
function CropDialog({ file, aspect, round, title, maxWidth, onDone, onCancel }: {
  file: File; aspect: number; round?: boolean; title: string; maxWidth: number; onDone: (file: File) => void | Promise<void>; onCancel: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [view, setView] = useState<CropView>(START);
  const [busy, setBusy] = useState(false);
  const frame: Size = { width: 320, height: Math.round(320 / aspect) };
  const natural = image ? { width: image.naturalWidth, height: image.naturalHeight } : null;

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    let gone = false;
    img.onload = () => { if (!gone) setImage(img); };
    img.onerror = () => { if (gone) return; toast.error("Görsel açılamadı"); onCancel(); };
    img.src = url;
    return () => { gone = true; URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  useEffect(() => {
    if (canvas.current && image) paint(canvas.current, image, frame, view, 2);
  });

  const change = (next: CropView) => { if (natural) setView(clampCrop(natural, frame, next)); };

  async function finish() {
    if (!image || !natural) return;
    setBusy(true);
    try {
      const size = cropOutputSize(natural, frame, view, maxWidth);
      const out = document.createElement("canvas");
      out.width = size.width;
      out.height = size.height;
      paint(out, image, frame, view, size.width / frame.width);
      const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/jpeg", 0.88));
      if (!blob) throw new Error("Görsel hazırlanamadı");
      await onDone(new File([blob], "gorsel.jpg", { type: "image/jpeg" }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Görsel hazırlanamadı");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>Sürükleyerek yerleştir, kaydırarak yakınlaştır, gerekirse döndür.</DialogDescription></DialogHeader>
        <div className="relative mx-auto w-full max-w-80 touch-none select-none overflow-hidden rounded-xl bg-black" style={{ aspectRatio: String(aspect) }}>
          <canvas
            ref={canvas}
            width={frame.width * 2}
            height={frame.height * 2}
            data-testid="crop-canvas"
            aria-label="Kırpma alanı"
            className="size-full cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; }}
            onPointerMove={(e) => {
              const from = drag.current;
              if (!from || from.id !== e.pointerId) return;
              const k = frame.width / e.currentTarget.clientWidth;
              change({ ...view, x: view.x + (e.clientX - from.x) * k, y: view.y + (e.clientY - from.y) * k });
              drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
          />
          {round ? <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgb(0_0_0/0.55)] ring-2 ring-white/80" /> : null}
          {!image ? <span className="absolute inset-0 grid place-items-center text-white"><Loader2 className="animate-spin" /></span> : null}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Slider aria-label="Yakınlaştırma" min={MIN_ZOOM} max={MAX_ZOOM} step={0.01} value={[view.zoom]} disabled={!image || busy} onValueChange={([zoom]) => change({ ...view, zoom: zoom ?? MIN_ZOOM })} />
          <Button type="button" variant="secondary" size="icon" aria-label="Döndür" disabled={!image || busy} onClick={() => change({ ...view, turns: view.turns + 1, x: 0, y: 0 })}><RotateCw /></Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Vazgeç</Button>
          <Button type="button" disabled={!image || busy} onClick={() => void finish()}>{busy ? <Loader2 className="animate-spin" /> : null}Kullan</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A button that picks a picture, lets the player crop it to the given shape, then hands over the cropped file. */
export function CropPick({ aspect, round, title, label, maxWidth = 1280, disabled, className, children, onCropped }: {
  aspect: number; round?: boolean; title: string; label: string; maxWidth?: number; disabled?: boolean; className?: string; children?: ReactNode; onCropped: (file: File) => void | Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  return (
    <>
      <input ref={input} type="file" accept="image/*" className="sr-only" aria-label={label} onChange={(e) => {
        const picked = e.target.files?.[0];
        e.target.value = "";
        if (!picked) return;
        if (!picked.type.startsWith("image/")) { toast.error("Yalnızca görsel seçebilirsin"); return; }
        if (picked.size > 20 * 1024 * 1024) { toast.error("Görsel en fazla 20 MB olabilir"); return; }
        setFile(picked);
      }} />
      {children ? (
        <button type="button" disabled={disabled} aria-label={label} className={className} onClick={() => input.current?.click()}>{children}</button>
      ) : (
        <Button type="button" variant="secondary" disabled={disabled} className={cn("rounded-full", className)} onClick={() => input.current?.click()}><ImagePlus />{label}</Button>
      )}
      {file ? <CropDialog file={file} aspect={aspect} round={round ?? false} title={title} maxWidth={maxWidth} onCancel={() => setFile(null)} onDone={async (cropped) => { await onCropped(cropped); setFile(null); }} /> : null}
    </>
  );
}
