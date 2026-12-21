import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Box, FileText, ImagePlus, Loader2, Newspaper, Plus, Video, X } from "lucide-react";

import { makeVideoPoster, videoProblem } from "@/lib/video-post";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createPost, uploadImage, uploadMcFile, uploadVideo, type PostKind } from "@/lib/data";
import type { ComposeMode } from "@/lib/compose";
import { formatBytes, MC_ACCEPT, mcFileProblem, mcKindLabel } from "@/lib/mc-files";
import { ARTICLE_MAX, ARTICLE_TITLE_MAX, articleProblem, POLL_OPTION_LENGTH, POLL_OPTION_MAX, pollOptions, pollProblem, POST_MAX, POST_PHOTO_MAX } from "@/lib/post-kinds";
import { cn } from "@/lib/utils";

import { GameSelect } from "./game-picker";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

const KINDS = [
  { id: "post", label: "Gönderi", icon: Newspaper },
  { id: "poll", label: "Anket", icon: BarChart3 },
  { id: "article", label: "Makale", icon: FileText },
] as const satisfies readonly { id: PostKind; label: string; icon: typeof Newspaper }[];

export function Composer({ onDone, mode = "post" }: { onDone?: () => void; mode?: ComposeMode }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const mcInput = useRef<HTMLInputElement>(null);
  const [mcFile, setMcFile] = useState<File | null>(null);
  const [kind, setKind] = useState<PostKind>("post");
  const [title, setTitle] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [content, setContent] = useState("");
  const [game, setGame] = useState("");
  /** One video, or up to four photos. */
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const first = files[0] ?? null;
  const isVideo = first?.type.startsWith("video/") ?? false;
  /** Feed-video mode: the post is the video itself, so one must be picked. */
  const videoMode = mode === "video";
  const poll = kind === "poll";
  const article = kind === "article";
  const max = article ? ARTICLE_MAX : POST_MAX;

  const publish = useMutation({
    mutationFn: async () => {
      if (poll) {
        const problem = pollProblem(content, options);
        if (problem) throw new Error(problem);
        await createPost({ authorId: me.id, content: content.trim(), imagePath: null, game: game || null, kind: "poll", pollOptions: pollOptions(options) });
        return;
      }
      if (article) {
        const problem = articleProblem(title, content);
        if (problem) throw new Error(problem);
      }
      if (mcFile) {
        // A Minecraft share is a normal post carrying the file; a picked image becomes its cover.
        const shared = await uploadMcFile(me.id, mcFile);
        const imagePath = first && !isVideo ? await uploadImage(me.id, first) : null;
        await createPost({ authorId: me.id, content: content.trim(), imagePath, file: shared, game: game || "Minecraft" });
        return;
      }
      if (first && isVideo) {
        const poster = await makeVideoPoster(first);
        const videoPath = await uploadVideo(me.id, first);
        const imagePath = poster ? await uploadImage(me.id, poster) : null;
        await createPost({ authorId: me.id, content: content.trim(), imagePath, videoPath, game: game || null });
        return;
      }
      const paths = await Promise.all(files.map((file) => uploadImage(me.id, file)));
      await createPost({ authorId: me.id, content: content.trim(), imagePath: paths[0] ?? null, extraImages: paths.slice(1), game: game || null, kind, ...(article ? { title } : {}) });
    },
    onSuccess: () => {
      setContent("");
      setTitle("");
      setOptions(["", ""]);
      setGame("");
      setFiles([]);
      setMcFile(null);
      toast.success(videoMode ? "Videon akışta paylaşıldı" : poll ? "Anketin paylaşıldı" : article ? "Makalen paylaşıldı" : "Gönderin paylaşıldı");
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

  const ready = videoMode ? isVideo : poll ? pollProblem(content, options) === null : article ? articleProblem(title, content) === null : content.trim().length > 0 || files.length > 0 || mcFile !== null;
  const canPublish = ready && !publish.isPending;
  const remaining = max - content.length;

  function pick(list: FileList | null) {
    const picked = Array.from(list ?? []);
    const video = picked.find((file) => file.type.startsWith("video/"));
    if (video) {
      const problem = videoProblem(video);
      if (problem) toast.error(problem);
      else if (mcFile) toast.error("Minecraft dosyasına yalnızca kapak görseli eklenebilir");
      else if (article) toast.error("Makaleye yalnızca fotoğraf eklenebilir");
      else setFiles([video]);
      return;
    }
    if (picked.length === 0) return;
    if (videoMode) return void toast.error("Buraya yalnızca video ekleyebilirsin");
    const photos = [...(isVideo ? [] : files), ...picked.filter((file) => file.type.startsWith("image/"))];
    const limit = mcFile ? 1 : POST_PHOTO_MAX;
    if (photos.length > limit) toast.error(mcFile ? "Minecraft dosyasına tek kapak görseli eklenebilir" : `En fazla ${POST_PHOTO_MAX} fotoğraf ekleyebilirsin`);
    setFiles(photos.slice(0, limit));
  }

  return (
    <form
      className="panel relative overflow-hidden p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (canPublish) publish.mutate();
      }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 ember-line" />
      {mode === "post" ? (
        <div role="tablist" aria-label="Gönderi türü" className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-secondary p-1">
          {KINDS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={kind === id} disabled={publish.isPending}
              onClick={() => { setKind(id); if (id !== "post") setMcFile(null); if (id === "poll" || (id === "article" && isVideo)) setFiles([]); }}
              className={cn("inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-bold", kind === id ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
              <Icon className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        <UserAvatar person={me} className="size-11" />
        <div className="min-w-0">
          {article ? (
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={ARTICLE_TITLE_MAX} placeholder="Makale başlığı" aria-label="Makale başlığı"
              className="mb-2 w-full border-b border-border bg-transparent pb-2 text-lg font-extrabold outline-hidden placeholder:text-muted-foreground" />
          ) : null}
          <textarea
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={max}
            rows={videoMode || poll ? 2 : article ? 8 : 3}
            placeholder={videoMode ? "Videona bir açıklama yaz…" : poll ? "Sorunu yaz…" : article ? "Makaleni yaz…" : mode === "minecraft" ? "Dünyanı ya da modunu anlat: adı, sürümü, içinde neler var…" : "Bugün ne oynadın? Bir an, bir skor, bir taktik paylaş…"}
            aria-label={poll ? "Anket sorusu" : article ? "Makale metni" : "Gönderi metni"}
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed outline-hidden placeholder:text-muted-foreground"
          />
          {poll ? (
            <fieldset className="mt-2 space-y-2">
              <legend className="sr-only">Anket seçenekleri</legend>
              {options.map((option, index) => (
                <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <input value={option} maxLength={POLL_OPTION_LENGTH} placeholder={`${index + 1}. seçenek`} aria-label={`${index + 1}. seçenek`}
                    onChange={(e) => setOptions(options.map((o, i) => (i === index ? e.target.value : o)))}
                    className="h-10 w-full rounded-lg border border-input bg-secondary px-3 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
                  {options.length > 2 ? <button type="button" aria-label={`${index + 1}. seçeneği kaldır`} onClick={() => setOptions(options.filter((_, i) => i !== index))} className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"><X className="size-4" /></button> : <span />}
                </div>
              ))}
              {options.length < POLL_OPTION_MAX ? <Button type="button" variant="ghost" size="sm" onClick={() => setOptions([...options, ""])}><Plus />Seçenek ekle</Button> : null}
            </fieldset>
          ) : null}
          {previews.length > 0 && isVideo ? (
            <div className="relative mt-2 overflow-hidden rounded-xl border border-border">
              <video src={previews[0]} controls playsInline muted aria-label="Seçilen videonun önizlemesi" className={videoMode ? "mx-auto aspect-[9/16] max-h-80 bg-black object-contain" : "max-h-72 w-full bg-black"} />
              <button type="button" onClick={() => setFiles([])} aria-label="Videoyu kaldır" className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5 text-foreground backdrop-blur-sm hover:bg-background"><X className="size-4" /></button>
            </div>
          ) : previews.length > 0 ? (
            <ul className={cn("mt-2 grid gap-1.5", previews.length > 1 ? "grid-cols-2" : "grid-cols-1")} data-testid="composer-photos">
              {previews.map((url, index) => (
                <li key={url} className="relative overflow-hidden rounded-xl border border-border">
                  <img src={url} alt={`Seçilen ${index + 1}. fotoğraf`} className={cn("w-full object-cover", previews.length > 1 ? "aspect-square" : "max-h-72")} />
                  <button type="button" onClick={() => setFiles(files.filter((_, i) => i !== index))} aria-label={`${index + 1}. fotoğrafı kaldır`} className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5 text-foreground backdrop-blur-sm hover:bg-background"><X className="size-4" /></button>
                </li>
              ))}
            </ul>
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
            setFiles(isVideo ? [] : files.slice(0, 1));
          }}
        />
        <input
          ref={fileInput}
          type="file"
          multiple={!videoMode}
          accept={videoMode ? "video/mp4,video/webm,video/quicktime" : article ? "image/*" : "image/*,video/mp4,video/webm,video/quicktime"}
          className="sr-only"
          aria-label={videoMode ? "Video ekle" : "Fotoğraf veya video ekle"}
          onChange={(e) => { pick(e.target.files); e.target.value = ""; }}
        />
        {poll ? null : (
          <Button type="button" variant="secondary" size="sm" className="h-9 rounded-full" onClick={() => fileInput.current?.click()}>
            {videoMode ? <><Video className="text-primary" /> Video seç</> : article ? <><ImagePlus className="text-primary" /> Fotoğraf</> : <><ImagePlus className="text-primary" /> Fotoğraflar / Video</>}
          </Button>
        )}
        {videoMode || kind !== "post" ? null : <Button type="button" variant={mode === "minecraft" && !mcFile ? "default" : "secondary"} size="sm" className="h-9 rounded-full" onClick={() => mcInput.current?.click()}>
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
