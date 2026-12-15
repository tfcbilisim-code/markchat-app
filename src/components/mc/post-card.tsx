import { BubbleBox } from "./chat-bubble";
import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Download, Gamepad2, Heart, Loader2, Maximize2, MessageCircle, MoreHorizontal, Play, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { UserBadges } from "./user-badges";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  addComment,
  commentsQuery,
  deleteComment,
  deletePost,
  fileDownloadUrl,
  setLike,
  type PostView,
} from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { formatBytes, mcKindLabel } from "@/lib/mc-files";
import { cn } from "@/lib/utils";

import { canDeletePost } from "@/lib/moderation";

import { useIsAdmin } from "./admin-actions";
import { SidebarIcon } from "./sidebar-icon";
import { useMe } from "./use-me";
import { MediaImage, useMediaUrl, UserAvatar } from "./user-avatar";

function PostVideo({ path, posterPath }: { path: string; posterPath: string | null }) {
  const src = useMediaUrl(path);
  const poster = useMediaUrl(posterPath);
  return <video src={src ?? undefined} poster={poster ?? undefined} controls playsInline preload="metadata" className="mt-3 max-h-[80dvh] w-full bg-black" />;
}

/** A shared Minecraft world or add-on: downloading it under its own name lets the phone offer "open in Minecraft". */
function PostFile({ file }: { file: NonNullable<PostView["file"]> }) {
  const download = useMutation({
    mutationFn: () => fileDownloadUrl(file.path, file.name),
    onSuccess: (url) => { window.location.assign(url); },
    onError: (e) => toast.error(e.message || "Dosya indirilemedi"),
  });
  return (
    <div data-testid="post-file" className="mx-4 mt-3 space-y-3 rounded-2xl border border-border bg-secondary/60 p-3 sm:mx-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <SidebarIcon name="menu-minecraft" className="size-12" />
        <div className="min-w-0">
          <p className="truncate font-bold">{file.name}</p>
          <p className="text-xs text-muted-foreground">{mcKindLabel(file.name)} · {formatBytes(file.size)}</p>
        </div>
      </div>
      <Button type="button" className="w-full rounded-full font-bold" disabled={download.isPending} onClick={() => download.mutate()}>
        {download.isPending ? <Loader2 className="animate-spin" /> : <Download />}İndir ve Minecraft’ta aç
      </Button>
      <p className="text-xs text-muted-foreground">İndirme bitince dosyaya dokun; telefonun “Minecraft ile aç” seçeneğini sunar ve oyun içe aktarır.</p>
    </div>
  );
}

/** A post in the feed; `expanded` is the full-screen view with the whole image and open comments. */
export function PostCard({ post, expanded = false, onDeleted }: { post: PostView; expanded?: boolean; onDeleted?: () => void }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [showComments, setShowComments] = useState(expanded);
  const refreshPosts = () => Promise.all([queryClient.invalidateQueries({ queryKey: ["posts"] }), invalidateActivityRewards(queryClient)]);

  const like = useMutation({
    mutationFn: (next: boolean) => setLike(post.id, me.id, next),
    onError: () => toast.error("Beğeni kaydedilemedi"),
    onSettled: refreshPosts,
  });
  const remove = useMutation({
    mutationFn: () => deletePost(post.id),
    onSuccess: () => {
      toast.success("Gönderi silindi");
      onDeleted?.();
      return Promise.all([refreshPosts(), queryClient.invalidateQueries({ queryKey: ["profile"] })]);
    },
    onError: () => toast.error("Gönderi silinemedi"),
  });

  const liked = like.isPending ? (like.variables ?? post.likedByMe) : post.likedByMe;
  const likeCount = post.likeCount + (liked === post.likedByMe ? 0 : liked ? 1 : -1);
  const canDelete = canDeletePost(useIsAdmin(), post.author.id === me.id);

  return (
    <article className={expanded ? "overflow-hidden" : "panel lazy-paint overflow-hidden"}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pt-4 sm:px-5">
        <Link to="/u/$username" params={{ username: post.author.username }} aria-label={`${post.author.username} profili`}>
          <UserAvatar person={post.author} className="size-11" />
        </Link>
        <div className="min-w-0">
          <Link
            to="/u/$username"
            params={{ username: post.author.username }}
            className="flex min-w-0 items-center gap-1 font-semibold hover:text-primary"
          >
            <span className="truncate">{post.author.username}</span>
            <UserBadges userId={post.author.id} />
          </Link>
          <p className="truncate text-xs text-muted-foreground">
            @{post.author.username} · <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
          </p>
        </div>
        {canDelete ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="rounded-full" aria-label="Gönderi seçenekleri">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                disabled={remove.isPending}
                onSelect={() => remove.mutate()}
              >
                <Trash2 /> Gönderiyi sil
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {post.game ? (
        <div className="px-4 pt-3 sm:px-5">
          <Link
            to="/akis"
            search={{ game: post.game }}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20"
          >
            <Gamepad2 className="size-3.5" /> {post.game}
          </Link>
        </div>
      ) : null}

      {post.content ? (
        expanded ? (
          <p className="whitespace-pre-wrap break-words px-4 pt-3 text-base leading-relaxed sm:px-5">{post.content}</p>
        ) : (
          <Link to="/gonderi/$postId" params={{ postId: post.id }} className="block whitespace-pre-wrap break-words px-4 pt-3 text-[15px] leading-relaxed sm:px-5">
            {post.content}
          </Link>
        )
      ) : null}

      {post.videoPath ? (
        expanded ? (
          <PostVideo path={post.videoPath} posterPath={post.imagePath} />
        ) : (
          <Link to="/videolar" search={{ v: post.id }} aria-label="Videoyu izle" className="relative mt-3 block border-y border-border bg-muted">
            {post.imagePath ? <MediaImage path={post.imagePath} alt="" className="aspect-video max-h-[32rem] w-full object-cover" /> : <div className="aspect-video w-full" />}
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-background/80 text-foreground"><Play className="size-7 fill-current" /></span>
            </span>
          </Link>
        )
      ) : post.imagePath ? (
        expanded ? (
          <div className="mt-3 bg-muted">
            <MediaImage path={post.imagePath} alt={`${post.author.username} tarafından paylaşılan görsel`} className="min-h-40 w-full object-contain" />
          </div>
        ) : (
          <Link to="/gonderi/$postId" params={{ postId: post.id }} aria-label="Gönderiyi tam ekran aç" className="mt-3 block border-y border-border bg-muted">
            <MediaImage
              path={post.imagePath}
              alt={`${post.author.username} tarafından paylaşılan görsel`}
              className="aspect-video max-h-[32rem] w-full object-cover"
            />
          </Link>
        )
      ) : null}

      {post.file ? <PostFile file={post.file} /> : null}

      <div className="flex items-center gap-1 px-2 py-2 sm:px-3">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={liked ? "Beğeniyi geri al" : "Beğen"}
          disabled={like.isPending}
          onClick={() => like.mutate(!liked)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors hover:bg-primary/10",
            liked ? "text-primary" : "text-muted-foreground",
          )}
        >
          <Heart className={cn("size-5 transition-transform", liked && "scale-110 fill-primary")} />
          <span>{likeCount}</span>
        </button>
        <button
          type="button"
          aria-expanded={showComments}
          aria-label="Yorumlar"
          onClick={() => setShowComments((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors hover:bg-primary/10",
            showComments ? "text-primary" : "text-muted-foreground",
          )}
        >
          <MessageCircle className="size-5" />
          <span>{post.commentCount}</span>
        </button>
        {expanded ? null : (
          <Link
            to="/gonderi/$postId"
            params={{ postId: post.id }}
            aria-label="Tam ekran aç"
            className="ml-auto inline-flex items-center rounded-full px-3 py-2 text-muted-foreground transition-colors hover:bg-primary/10"
          >
            <Maximize2 className="size-5" />
          </Link>
        )}
      </div>

      {showComments ? <Comments postId={post.id} /> : null}
    </article>
  );
}

function Comments({ postId }: { postId: string }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const { data: comments, isPending, isError } = useQuery(commentsQuery(postId));
  const refresh = () =>
    Promise.all([
      invalidateActivityRewards(queryClient),
      queryClient.invalidateQueries({ queryKey: ["comments", postId] }),
      queryClient.invalidateQueries({ queryKey: ["posts"] }),
    ]);
  const add = useMutation({
    mutationFn: (content: string) => addComment(postId, me.id, content),
    onSuccess: () => {
      setText("");
      return refresh();
    },
    onError: () => toast.error("Yorum gönderilemedi"),
  });
  const remove = useMutation({
    mutationFn: deleteComment,
    onSuccess: refresh,
    onError: () => toast.error("Yorum silinemedi"),
  });
  const trimmed = text.trim();

  return (
    <div className="border-t border-border bg-background/40 px-4 py-4 sm:px-5">
      {isPending ? (
        <p className="text-sm text-muted-foreground">Yorumlar yükleniyor…</p>
      ) : isError ? (
        <p className="text-sm text-destructive">Yorumlar yüklenemedi.</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Henüz yorum yok. İlk yorumu sen yaz.</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
              <UserAvatar person={c.author} className="size-8 text-xs" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Link
                    to="/u/$username"
                    params={{ username: c.author.username }}
                    className="truncate text-sm font-semibold hover:text-primary"
                  >
                    {c.author.username}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(c.createdAt)}</span>
                  {c.author.id === me.id ? (
                    <button
                      type="button"
                      aria-label="Yorumu sil"
                      onClick={() => remove.mutate(c.id)}
                      className="ml-auto shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ) : null}
                </div>
                {/* The author's worn chat bubble shows on comments too. */}
                <div className="mt-1 flex" data-testid="comment-body"><BubbleBox bubbleId={c.author.chat_bubble} className="max-w-full rounded-tl-sm bg-secondary text-foreground"><p className="whitespace-pre-wrap break-words">{c.content}</p></BubbleBox></div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmed) add.mutate(trimmed);
        }}
      >
        <UserAvatar person={me} className="size-8 text-xs" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Yorum yaz…"
          aria-label="Yorum yaz"
          className="h-10 w-full rounded-full border border-input bg-secondary px-4 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" size="icon" className="rounded-full" disabled={!trimmed || add.isPending} aria-label="Yorumu gönder">
          <Send />
        </Button>
      </form>
    </div>
  );
}
