import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, X } from "lucide-react";

import { makeVideoPoster, videoProblem } from "@/lib/video-post";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createPost, uploadImage, uploadVideo } from "@/lib/data";
import { cn } from "@/lib/utils";

import { GameSelect } from "./game-picker";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

const MAX = 1000;

export function Composer({ onDone }: { onDone?: () => void }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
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
      toast.success("Gönderin paylaşıldı");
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
  const canPublish = (content.trim().length > 0 || file !== null) && !publish.isPending;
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
            rows={3}
            placeholder="Bugün ne oynadın? Bir an, bir skor, bir taktik paylaş…"
            aria-label="Gönderi metni"
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed outline-hidden placeholder:text-muted-foreground"
          />
          {preview ? (
            <div className="relative mt-2 overflow-hidden rounded-xl border border-border">
              {isVideo ? (
                <video src={preview} controls playsInline muted aria-label="Seçilen videonun önizlemesi" className="max-h-72 w-full bg-black" />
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
          ) : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <input
          ref={fileInput}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          className="sr-only"
          aria-label="Görsel veya video ekle"
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null;
            const problem = picked?.type.startsWith("video/") ? videoProblem(picked) : null;
            if (problem) toast.error(problem);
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
          <ImagePlus className="text-primary" /> Görsel / Video
        </Button>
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
