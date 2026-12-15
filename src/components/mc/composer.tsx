import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Box, ImagePlus, Loader2, Video, X } from "lucide-react";

import { makeVideoPoster, videoProblem } from "@/lib/video-post";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createPost, uploadImage, uploadMcFile, uploadVideo } from "@/lib/data";
import type { ComposeMode } from "@/lib/compose";
import { formatBytes, MC_ACCEPT, mcFileProblem, mcKindLabel } from "@/lib/mc-files";
import { cn } from "@/lib/utils";

import { GameSelect } from "./game-picker";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

const MAX = 1000;

export function Composer({ onDone, mode = "post" }: { onDone?: () => void; mode?: ComposeMode }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const mcInput = useRef<HTMLInputElement>(null);
  const [mcFile, setMcFile] = useState<File | null>(null);
  const [content, setContent] = useState("");
  const [game, setGame] = useState("");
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

  const publish = useMutation({
    mutationFn: async () => {
      if (mcFile) {
        // A Minecraft share is a normal post carrying the file; a picked image becomes its cover.
        const shared = await uploadMcFile(me.id, mcFile);
        const imagePath = file && !isVideo ? await uploadImage(me.id, file) : null;
        await createPost({ authorId: me.id, content: content.trim(), imagePath, file: shared, game: game || "Minecraft" });
        return;
      }
      if (file && isVideo) {
        const poster = await makeVideoPoster(file);
        const videoPath = await uploadVideo(me.id, file);
        const imagePath = poster ? await uploadImage(me.id, poster) : null;
        await createPost({ authorId: me.id, content: content.trim(), imagePath, videoPath, game: game || null });
        return;
      }
      const imagePath = file ? await uploadImage(me.id, file) : null;
      await createPost({ authorId: me.id, content: content.trim(), imagePath, game: game || null });
    },
    onSuccess: () => {
      setContent("");
      setGame("");
      setFile(null);
      setMcFile(null);
      toast.success(videoMode ? "Videon akışta paylaşıldı" : "Gönderin paylaşıldı");
      onDone?.();
      return Promise.all([
        invalidateActivityRewards(queryClient),
        queryClient.invalidateQueries({ queryKey: ["posts"] }),
        queryClient.invalidateQueries({ queryKey: ["trending-games"] }),
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
      ]);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Gönderi paylaşılamadı"),
  });

  const isVideo = file?.type.startsWith("video/") ?? false;
  /** Feed-video mode: the post is the video itself, so one must be picked. */
  const videoMode = mode === "video";
  const canPublish = (videoMode ? isVideo : content.trim().length > 0 || file !== null || mcFile !== null) && !publish.isPending;
  const remaining = MAX - content.length;

  return (
    <form
      className="panel relative overflow-hidden p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (canPublish) publish.mutate();
      }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 ember-line" />
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        <UserAvatar person={me} className="size-11" />
        <div className="min-w-0">
          <textarea
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MAX}
            rows={videoMode ? 2 : 3}
            placeholder={videoMode ? "Videona bir açıklama yaz…" : mode === "minecraft" ? "Dünyanı ya da modunu anlat: adı, sürümü, içinde neler var…" : "Bugün ne oynadın? Bir an, bir skor, bir taktik paylaş…"}
            aria-label="Gönderi metni"
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed outline-hidden placeholder:text-muted-foreground"
          />
          {preview ? (
            <div className="relative mt-2 overflow-hidden rounded-xl border border-border">
              {isVideo ? (
                <video src={preview} controls playsInline muted aria-label="Seçilen videonun önizlemesi" className={videoMode ? "mx-auto aspect-[9/16] max-h-80 bg-black object-contain" : "max-h-72 w-full bg-black"} />
              ) : (
                <img src={preview} alt="Seçilen görselin önizlemesi" className="max-h-72 w-full object-cover" />
              )}
              <button
                type="button"
                onClick={() => setFile(null)}
                aria-label={isVideo ? "Videoyu kaldır" : "Görseli kaldır"}
                className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5 text-foreground backdrop-blur-sm hover:bg-background"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : videoMode ? (
            <button type="button" onClick={() => fileInput.current?.click()} className="mt-2 flex aspect-[9/16] max-h-64 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/60 text-sm font-semibold hover:border-primary">
              <Video className="size-9 text-primary" aria-hidden="true" />
              Video seç
              <span className="px-4 text-center text-xs font-normal text-muted-foreground">Dikey video en iyi görünür · MP4, WebM veya MOV · en fazla 50 MB</span>
            </button>
          ) : null}
          {mcFile ? (
            <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-secondary/60 p-3">
              <Box className="size-7 text-primary" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{mcFile.name}</span>
                <span className="block text-xs text-muted-foreground">{mcKindLabel(mcFile.name)} · {formatBytes(mcFile.size)}</span>
              </span>
              <button type="button" onClick={() => setMcFile(null)} aria-label="Minecraft dosyasını kaldır" className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
            </div>
          ) : mode === "minecraft" ? (
            <p className="mt-2 text-xs text-muted-foreground">Aşağıdaki “Minecraft dosyası” düğmesiyle .mcworld, .mcpack, .mcaddon, .mctemplate ya da .zip dosyanı ekle (en fazla 50 MB).</p>
          ) : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <input
          ref={mcInput}
          type="file"
          accept={MC_ACCEPT}
          className="sr-only"
          aria-label="Minecraft dünyası veya modu ekle"
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null;
            e.target.value = "";
            if (!picked) return;
            const problem = mcFileProblem(picked);
            if (problem) return void toast.error(problem);
            setMcFile(picked);
            if (file?.type.startsWith("video/")) setFile(null);
          }}
        />
        <input
          ref={fileInput}
          type="file"
          accept={videoMode ? "video/mp4,video/webm,video/quicktime" : "image/*,video/mp4,video/webm,video/quicktime"}
          className="sr-only"
          aria-label={videoMode ? "Video ekle" : "Görsel veya video ekle"}
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null;
            const problem = picked?.type.startsWith("video/") ? videoProblem(picked) : null;
            if (problem) toast.error(problem);
            else if (picked?.type.startsWith("video/") && mcFile) toast.error("Minecraft dosyasına yalnızca kapak görseli eklenebilir");
            else if (videoMode && picked && !picked.type.startsWith("video/")) toast.error("Buraya yalnızca video ekleyebilirsin");
            else setFile(picked);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-9 rounded-full"
          onClick={() => fileInput.current?.click()}
        >
          {videoMode ? <><Video className="text-primary" /> Video seç</> : <><ImagePlus className="text-primary" /> Görsel / Video</>}
        </Button>
        {videoMode ? null : <Button type="button" variant={mode === "minecraft" && !mcFile ? "default" : "secondary"} size="sm" className="h-9 rounded-full" onClick={() => mcInput.current?.click()}>
          <Box /> Minecraft dosyası
        </Button>}
        <GameSelect value={game} onChange={setGame} placeholder="Oyun etiketi" className="w-auto min-w-36" />
        <span
          className={cn(
            "ml-auto text-xs tabular-nums",
            remaining < 50 ? "text-destructive" : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {remaining}
        </span>
        <Button type="submit" disabled={!canPublish} className="rounded-full bg-primary px-5 font-bold shadow-glow">
          {publish.isPending ? <Loader2 className="animate-spin" /> : null}
          Paylaş
        </Button>
      </div>
    </form>
  );
}
