import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Flame, MessageCircle, Play, Video, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { useMe } from "@/components/mc/use-me";
import { useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { UserBadges } from "@/components/mc/user-badges";
import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { setLike, videoPostsQuery, type PostView } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/videolar")({
  validateSearch: z.object({ v: z.string().optional() }),
  head: () => pageHead("Videolar", "Oyuncuların paylaştığı videoları yukarı kaydırarak izle."),
  component: ReelsPage,
});

const ROUND = "flex size-11 items-center justify-center rounded-full bg-black/55 text-white";

function Reel({ post, muted }: { post: PostView; muted: boolean }) {
  const me = useMe();
  const client = useQueryClient();
  const box = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const src = useMediaUrl(post.videoPath);
  const poster = useMediaUrl(post.imagePath);
  const like = useMutation({
    mutationFn: (next: boolean) => setLike(post.id, me.id, next),
    onError: () => toast.error("Beğeni kaydedilemedi"),
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: ["posts"] }), invalidateActivityRewards(client)]),
  });
  const liked = like.isPending ? (like.variables ?? post.likedByMe) : post.likedByMe;
  const likeCount = post.likeCount + (liked === post.likedByMe ? 0 : liked ? 1 : -1);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setActive(Boolean(entry?.isIntersecting)), { threshold: 0.6 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element || !src) return;
    if (active && !paused) void element.play().catch(() => setPaused(true));
    else element.pause();
  }, [active, paused, src]);

  const name = post.author.display_name || post.author.username;
  return (
    <section ref={box} id={`reel-${post.id}`} data-testid="reel" data-active={active} aria-label={`${name} videosu`} className="relative h-dvh snap-start snap-always bg-black">
      <video ref={video} src={src ?? undefined} poster={poster ?? undefined} preload="none" loop playsInline muted={muted} className="size-full object-contain" />
      <button type="button" aria-label={paused ? "Videoyu oynat" : "Videoyu duraklat"} aria-pressed={paused} onClick={() => setPaused((p) => !p)} className="absolute inset-0 flex items-center justify-center">
        {paused ? <span className="flex size-16 items-center justify-center rounded-full bg-black/55 text-white"><Play className="size-8 fill-current" /></span> : null}
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pr-20 pt-16 text-white">
        <Link to="/u/$username" params={{ username: post.author.username }} search={{ tab: "hakkinda" }} className="pointer-events-auto grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
          <UserAvatar person={post.author} className="size-9 ring-0" />
          <span className="flex min-w-0 items-center gap-1 font-bold"><span className="truncate">{name}</span><UserBadges userId={post.author.id} /></span>
        </Link>
        {post.content ? <p className="mt-2 line-clamp-3 whitespace-pre-wrap break-words text-sm">{post.content}</p> : null}
        {post.game ? <p className="mt-1 text-xs font-semibold text-white/80">{post.game}</p> : null}
      </div>
      <div className="absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-3 flex flex-col items-center gap-3 text-xs font-bold text-white">
        <button type="button" aria-pressed={liked} aria-label={liked ? "Beğeniyi geri al" : "Beğen"} onClick={() => like.mutate(!liked)} className={cn(ROUND, liked && "text-primary")}>
          <Flame className={cn("size-6", liked && "fill-current")} />
        </button>
        <span className="tabular-nums">{likeCount}</span>
        <Link to="/gonderi/$postId" params={{ postId: post.id }} aria-label="Yorumları aç" className={ROUND}><MessageCircle className="size-6" /></Link>
        <span className="tabular-nums">{post.commentCount}</span>
      </div>
    </section>
  );
}

function ReelsPage() {
  const me = useMe();
  const { v } = Route.useSearch();
  const videos = useQuery(videoPostsQuery(me.id));
  const [muted, setMuted] = useState(true);
  const jumped = useRef(false);
  const ready = videos.isSuccess;

  useEffect(() => {
    if (!ready || jumped.current) return;
    jumped.current = true;
    if (v) document.getElementById(`reel-${v}`)?.scrollIntoView();
  }, [ready, v]);

  return (
    <div className="relative h-dvh bg-black text-white">
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <Link to="/akis" search={{ tab: "discover", game: "" }} aria-label="Keşfete dön" className={cn(ROUND, "pointer-events-auto")}><ArrowLeft className="size-6" /></Link>
        <h1 className="text-center text-base font-bold">Videolar</h1>
        <button type="button" aria-pressed={!muted} aria-label={muted ? "Sesi aç" : "Sesi kapat"} onClick={() => setMuted((m) => !m)} className={cn(ROUND, "pointer-events-auto")}>
          {muted ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}
        </button>
      </header>
      {videos.isPending ? (
        <div className="p-4 pt-20"><ListSkeleton rows={2} /></div>
      ) : videos.isError ? (
        <div className="p-4 pt-20"><LoadError onRetry={() => void videos.refetch()} /></div>
      ) : videos.data.length === 0 ? (
        <div className="p-4 pt-20 text-foreground"><EmptyState icon={Video} title="Henüz video yok" text="Alttaki + düğmesinden Gönderi’yi seçip ilk videoyu sen paylaş." /></div>
      ) : (
        <main data-testid="reels" className="h-dvh snap-y snap-mandatory overflow-y-auto overscroll-contain">
          {videos.data.map((post) => <Reel key={post.id} post={post} muted={muted} />)}
        </main>
      )}
    </div>
  );
}
