import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, Gamepad2, Newspaper, Send, Trash2, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { BubbleBox } from "@/components/mc/chat-bubble";
import { MessageReactions } from "@/components/mc/message-reactions";
import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { FeedSkeleton } from "@/components/mc/skeletons";
import { GameTile } from "@/components/mc/game-rooms";
import { RoomTile } from "@/components/mc/home-top";
import { PostCard } from "@/components/mc/post-card";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { useMe } from "@/components/mc/use-me";
import { useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { UserBadges } from "@/components/mc/user-badges";
import { Button } from "@/components/ui/button";
import {
  deleteGameChat,
  dynamicGamesQuery,
  gameChatQuery,
  gameLeaderboardQuery,
  gamePlayerCountQuery,
  gamePostCountQuery,
  gameRoomsQuery,
  postsQuery,
  registerDetectedGame,   
  sendGameChat,
  uploadImage,
} from "@/lib/data";
import { clockTime } from "@/lib/format";
import {
  ALL_GAMES,
  isBuiltInGame,
  isValidGameSlug,
  ROOM_COPY,
  ROOM_GAMES,
  ROOM_MESSAGE_MAX,
  roomGameTag,
  topRoom,
  type RoomGame,
} from "@/lib/game-rooms";
import { pageHead } from "@/lib/head";
import { isGuestMode } from "@/lib/guest-access";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "odalar", label: "Oyun odaları" },
  { id: "gonderiler", label: "Gönderiler" },
  { id: "liderlik", label: "Liderlik tablosu" },
  { id: "sohbet", label: "Sohbet" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export const Route = createFileRoute("/_authenticated/oyunlar")({
  validateSearch: z.object({
    oyun: z.string().optional(),
    sekme: z.string().optional(),
    ad: z.string().optional(),
    paket: z.string().optional(),
  }),
  head: () => pageHead("Oyunlar", "Her oyunun odaları, gönderileri, liderlik tablosu ve genel sohbeti."),
  loader: ({ context }) => context.queryClient.ensureQueryData(gameRoomsQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: GamesPage,
});

/** The "Tümü" tile: the accent square with a gamepad. */
function AllTile({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("grid aspect-square place-items-center rounded-[10%] bg-primary text-primary-foreground", className)}><Gamepad2 className="size-1/2" /></span>;
}

/** Tile for a game added automatically from Android. */
function DynamicGameTile({ iconPath, className }: { iconPath: string | null; className?: string }) {
  const url = useMediaUrl(iconPath);
  if (url) {
    return (
      <span aria-hidden="true" className={cn("relative block aspect-square shrink-0 overflow-hidden rounded-[10%] bg-secondary", className)}>
        <img src={url} alt="" width={256} height={256} loading="lazy" className="size-full scale-[1.18] object-cover" />
      </span>
    );
  }
  return <span aria-hidden="true" className={cn("grid aspect-square place-items-center rounded-[10%] bg-secondary text-foreground", className)}><Gamepad2 className="size-1/2" /></span>;
}

function GamesPage() {
  const me = useMe();
  const guest = isGuestMode();
  const client = useQueryClient();
  const { oyun, sekme, ad, paket } = Route.useSearch();
  const dynamicGames = useQuery({ ...dynamicGamesQuery, enabled: !guest });
  const dynamicList = dynamicGames.data ?? [];
  const dynamicList = dynamicGames.data ?? [];

  const builtIn: RoomGame | null = oyun && isBuiltInGame(oyun) ? oyun : null;
  const dynamic = !builtIn && oyun ? dynamicList.find((g) => g.slug === oyun) ?? null : null;
  const registeredRef = useRef<string>("");

      useEffect(() => {
    if (!paket || !ad || !oyun || builtIn || !isValidGameSlug(oyun)) return;
    const existing = dynamicList.find((g) => g.slug === oyun || g.package_name === paket);
    const icons = (window as unknown as { __mcDetectedIcons?: Record<string, string> }).__mcDetectedIcons;
    const iconB64 = icons?.[paket] ?? "";
    if (existing && (existing.icon_path || !iconB64)) return;
    const runKey = `${paket}:${iconB64 ? "icon" : "plain"}`;
    if (registeredRef.current === runKey) return;
    registeredRef.current = runKey;

    const run = async () => {
      let iconPath: string | null = null;
      if (iconB64) {
        const bytes = Uint8Array.from(atob(iconB64), (c) => c.charCodeAt(0));
        const file = new File([bytes], `${oyun}.png`, { type: "image/png" });
        iconPath = await uploadImage(me.id, file);
      }
      await registerDetectedGame({ packageName: paket, label: ad, iconPath });
      await client.invalidateQueries({ queryKey: ["games"] });
    };
    void run().catch(() => {
      registeredRef.current = "";
    });
  }, [ad, builtIn, client, dynamicList, me.id, oyun, paket]);

  const gameKey = builtIn ?? dynamic?.slug ?? null;
  const rooms = useQuery({ ...gameRoomsQuery, enabled: !guest });
  const tab: TabId = TABS.find((t) => t.id === sekme)?.id ?? "odalar";
  const tag = builtIn ? roomGameTag(builtIn) : dynamic?.label ?? "";
  const rooms = useQuery(gameRoomsQuery);
  const postCount = useQuery({ ...gamePostCountQuery(tag), enabled: !guest });
  const players = useQuery({ ...gamePlayerCountQuery(tag), enabled: !guest });
  const bestPoster = useMediaUrl(gameKey ? null : best?.poster_path);
  const postCount = useQuery(gamePostCountQuery(tag));
  const players = useQuery(gamePlayerCountQuery(tag));
  const visitors = list.reduce((sum, room) => sum + room.visitors, 0) + (players.data ?? 0);
  const title = builtIn ? ROOM_COPY[builtIn].label : dynamic?.label ?? "Tümü";

  return (
    <div className="mx-auto -mt-2 w-full max-w-3xl pb-6">
      <header className="relative isolate overflow-hidden rounded-2xl text-white" data-testid="game-header">
        {builtIn ? (
          <GameTile game={builtIn} className="absolute inset-0 -z-20 aspect-auto h-full w-full scale-150 object-cover blur-lg" />
        ) : dynamic ? (
          <DynamicGameTile iconPath={dynamic.icon_path} className="absolute inset-0 -z-20 aspect-auto h-full w-full scale-150 object-cover blur-lg" />
        ) : bestPoster ? (
          <img src={bestPoster} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        ) : best && isBuiltInGame(best.game) ? (
          <GameTile game={best.game} className="absolute inset-0 -z-20 aspect-auto h-full w-full scale-150 object-cover blur-lg" />
        ) : <span aria-hidden="true" className="absolute inset-0 -z-20 bg-secondary" />}
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-black/45" />
        <div className="px-4 pb-3 pt-5">
          {builtIn ? <GameTile game={builtIn} className="w-20" /> : dynamic ? <DynamicGameTile iconPath={dynamic.icon_path} className="w-20" /> : <AllTile className="w-20" />}
          <h1 className="mt-3 text-3xl font-extrabold leading-tight">{title}</h1>
          {!gameKey && best ? (
            <Link to="/oda/$roomId" params={{ roomId: best.id }} search={{ sekme: "sohbet" }} className="block truncate text-sm font-semibold">En popüler oda: {best.title}</Link>
          ) : null}
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="flex items-center gap-4 text-sm font-bold">
              <span className="flex items-center gap-1" data-testid="game-people" data-ready={players.isSuccess} aria-label={`${visitors} oyuncu`}><User className="size-4" aria-hidden="true" />{visitors.toLocaleString("tr-TR")}</span>
              <span className="flex items-center gap-1" aria-label={`${postCount.data ?? 0} gönderi`}><Newspaper className="size-4" aria-hidden="true" />{(postCount.data ?? 0).toLocaleString("tr-TR")}</span>
            </p>
           <Button asChild size="sm" className="font-extrabold uppercase"><Link to="/oyun-odalari" search={gameKey ? { oyun: gameKey } : {}}>Oda aç</Link></Button>
          </div>
        </div>
      </header>

      <nav className="flex gap-5 overflow-x-auto border-b border-border px-2" role="tablist" aria-label="Oyun bölümleri">
        {TABS.map((t) => (
          <Link key={t.id} to="/oyunlar" search={{ oyun: key, sekme: t.id }} replace role="tab" aria-selected={t.id === tab}
            className={cn("shrink-0 whitespace-nowrap border-b-2 py-3 text-sm font-extrabold uppercase", t.id === tab ? "border-primary text-foreground" : "border-transparent text-muted-foreground")}>
            {t.label}
          </Link>
        ))}
      </nav>

      <ul className="flex gap-3 overflow-x-auto px-2 py-4" aria-label="Oyunlar">
        {[null, ...ROOM_GAMES].map((g) => {
          const on = g === builtIn && !dynamic;
          return (
            <li key={g ?? ALL_GAMES} className="w-20 shrink-0">
              <Link to="/oyunlar" search={{ oyun: g ?? ALL_GAMES, sekme: tab }} replace aria-current={on ? "page" : undefined} data-testid="game-pick" className="flex flex-col items-center gap-1.5 text-center">
                {g ? <GameTile game={g} className="w-full" /> : <AllTile className="w-full" />}
                <span className={cn("line-clamp-2 border-b-2 pb-0.5 text-xs font-bold leading-tight", on ? "border-primary text-foreground" : "border-transparent text-muted-foreground")}>{g ? ROOM_COPY[g].label : "Tümü"}</span>
              </Link>
            </li>
          );
        })}
        {dynamicList.map((g) => {
          const on = dynamic?.slug === g.slug;
          return (
            <li key={g.slug} className="w-20 shrink-0">
              <Link to="/oyunlar" search={{ oyun: g.slug, sekme: tab }} replace aria-current={on ? "page" : undefined} data-testid="game-pick" className="flex flex-col items-center gap-1.5 text-center">
                <DynamicGameTile iconPath={g.icon_path} className="w-full" />
                <span className={cn("line-clamp-2 border-b-2 pb-0.5 text-xs font-bold leading-tight", on ? "border-primary text-foreground" : "border-transparent text-muted-foreground")}>{g.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    guest || rooms.isPending || rooms.isError ? <ListSkeleton rows={2} /> : list.length === 0 ? (
      <div className="px-2">
        {tab === "odalar" ? (
          rooms.isPending ? <ListSkeleton rows={2} /> : rooms.isError ? <LoadError onRetry={() => void rooms.refetch()} /> : list.length === 0 ? (
            <EmptyState icon={Gamepad2} title="Açık oda yok" text={gameKey ? `Şu an açık ${title} odası yok. İlk odayı sen aç.` : "Şu an açık oyun odası yok. İlk odayı sen aç."} />
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 pt-1">{list.map((room) => <RoomTile key={room.id} room={room} />)}</div>
          )
        ) : tab === "gonderiler" ? (
          <GamePosts tag={tag} title={title} />
        ) : tab === "liderlik" ? (
          <GameLeaders game={gameKey ?? ""} title={title} />
        ) : (
          <GameChat game={gameKey ?? "all"} title={title} />
        )}
      </div>
    </div>
  );
  
  const me = useMe();
  const guest = isGuestMode();
  const posts = useQuery({ ...postsQuery(me.id, { scope: "all", game: tag }), enabled: !guest });
  if (guest || posts.isPending || posts.isError) return <FeedSkeleton />;
  const posts = useQuery(postsQuery(me.id, { scope: "all", game: tag }));
  if (posts.isPending) return <FeedSkeleton />;
  if (posts.isError) return <LoadError onRetry={() => void posts.refetch()} />;
  if (posts.data.length === 0) return <EmptyState icon={Newspaper} title="Henüz gönderi yok" text={tag ? `${title} etiketiyle paylaşılan gönderiler burada görünür. Gönderi paylaşırken oyunu seç.` : "Henüz gönderi paylaşılmadı."} />;
  const guest = isGuestMode();
  const leaders = useQuery({ ...gameLeaderboardQuery(game), enabled: !guest });
  if (guest || leaders.isPending || leaders.isError) return <ListSkeleton rows={3} />;
function GameLeaders({ game, title }: { game: string; title: string }) {
  const leaders = useQuery(gameLeaderboardQuery(game));
  if (leaders.isPending) return <ListSkeleton rows={3} />;
  if (leaders.isError) return <LoadError onRetry={() => void leaders.refetch()} />;
  if (leaders.data.length === 0) return <EmptyState icon={Flame} title="Liderlik tablosu boş" text={`${title} odalarıyla popülerlik toplayan oyuncular burada sıralanır. Odana kişi geldikçe ve hediye aldıkça puanın artar.`} />;
  return (
    <ol className="space-y-2">
      {leaders.data.map((p, index) => (
        <li key={p.id} data-testid="game-leader">
          <Link to="/u/$username" params={{ username: p.username }} search={{ tab: "hakkinda" }} className="panel grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
            <span className={cn("grid size-7 place-items-center rounded-full text-sm font-extrabold", index === 0 ? "bg-nav-profile text-background" : index < 3 ? "bg-primary text-primary-foreground" : "bg-secondary")}>{index + 1}</span>
            <UserAvatar person={p} className="size-10" />
            <span className="flex min-w-0 items-center gap-1"><span className="truncate font-bold">{p.username}</span><UserBadges userId={p.id} /></span>
            <span className="flex items-center gap-1 text-sm font-extrabold"><Flame className="size-4 text-primary" aria-hidden="true" />{p.points.toLocaleString("tr-TR")}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function GameChat({ game, title }: { game: string; title: string }) {
  const me = useMe();
  const client = useQueryClient();
  const messages = useQuery(gameChatQuery(game));
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const trimmed = text.trim();
  const refresh = () => client.invalidateQueries({ queryKey: ["game-chat", game] });
  const send = useMutation({ mutationFn: (content: string) => sendGameChat(game, me.id, content), onSuccess: async () => { setText(""); await refresh(); }, onError: (e) => toast.error(e.message) });
  const remove = useMutation({ mutationFn: deleteGameChat, onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const lastId = messages.data?.at(-1)?.id;
  {guest || messages.isPending || messages.isError ? <ListSkeleton rows={3} /> : messages.data.length === 0 ? (
  return (
    <section aria-label={`${title} genel sohbeti`} className="panel overflow-hidden">
      <div className="h-[55dvh] space-y-3 overflow-y-auto px-3 py-4" aria-live="polite">
        {messages.isPending ? <p className="py-10 text-center text-sm text-muted-foreground">Yükleniyor…</p> : messages.isError ? <p className="py-10 text-center text-sm text-muted-foreground">Sohbet yüklenemedi.</p> : messages.data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{title} sohbetinde henüz mesaj yok. İlk mesajı sen yaz.</p>
        ) : messages.data.map((m) => m.author ? (
          <div key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2" data-testid="game-chat-message">
            <Link to="/u/$username" params={{ username: m.author.username }} search={{ tab: "hakkinda" }} aria-label={`${m.author.username} profili`}><UserAvatar person={m.author} className="size-9" /></Link>
            <div className="min-w-0">
              <p className="flex min-w-0 items-center gap-1.5 text-xs"><span className="truncate font-bold">{m.author.username}</span><UserBadges userId={m.author.id} /><time dateTime={m.created_at} className="shrink-0 text-[10px] text-muted-foreground">{clockTime(m.created_at)}</time></p>
              <div className="mt-1 flex"><BubbleBox bubbleId={m.author.chat_bubble} className="max-w-full rounded-tl-sm"><p className="whitespace-pre-wrap break-words">{m.content}</p></BubbleBox></div>
              <MessageReactions scope="game" messageId={m.id} rows={m.message_reactions} refreshKey={["game-chat", game]} />
            </div>
            {m.sender_id === me.id ? <Button variant="ghost" size="icon" aria-label="Mesajı sil" className="size-8 text-muted-foreground" disabled={remove.isPending} onClick={() => remove.mutate(m.id)}><Trash2 /></Button> : <span />}
          </div>
        ) : null)}
        <div ref={bottom} />
      </div>
      <form className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); if (trimmed && !send.isPending) send.mutate(trimmed); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={ROOM_MESSAGE_MAX} placeholder="Mesaj yaz…" aria-label="Mesaj yaz"
          className="h-11 w-full rounded-full border border-input bg-secondary px-4 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
        <Button type="submit" size="icon" disabled={!trimmed || send.isPending} aria-label="Mesajı gönder" className="size-11 rounded-full bg-primary"><Send /></Button>
      </form>
    </section>
  );
}
