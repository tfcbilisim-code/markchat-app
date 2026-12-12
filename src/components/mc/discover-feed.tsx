import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock, Compass, Radio, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { eventsQuery, gameRoomsQuery, liveStreamsQuery, playersQuery, postsQuery, type Author, type EventView, type LiveStream, type GameRoomView, type PlayerView, type PostView } from "@/lib/data";
import { mixDiscover } from "@/lib/discover";

import { EmptyState, ListSkeleton, LoadError } from "./empty-state";
import { FollowButton } from "./follow-button";
import { GameRoomCard } from "./game-rooms";
import { PostCard } from "./post-card";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";

type Stream = LiveStream & { profiles: Author | null };
type Item =
  | { kind: "post"; key: string; post: PostView }
  | { kind: "room"; key: string; room: GameRoomView }
  | { kind: "event"; key: string; event: EventView }
  | { kind: "stream"; key: string; stream: Stream }
  | { kind: "player"; key: string; player: PlayerView };

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" });
const LABEL = "text-xs font-semibold text-primary";

function StreamCard({ stream }: { stream: Stream }) {
  const host = stream.profiles;
  if (!host) return null;
  return (
    <Link to="/yayin/$userId" params={{ userId: stream.user_id }} className="panel grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4 hover:border-primary" data-testid="stream-card">
      <UserAvatar person={host} className="size-12" />
      <span className="min-w-0">
        <span className={LABEL}>Ortak Yayın</span>
        <span className="block truncate font-bold">{stream.title || "Yayında"}</span>
        <span className="block truncate text-xs text-muted-foreground">{host.display_name || host.username}</span>
      </span>
      <span className="rounded bg-destructive px-2 py-0.5 text-[0.625rem] font-bold text-destructive-foreground">YAYIN</span>
    </Link>
  );
}

function EventCard({ event }: { event: EventView }) {
  const tournament = event.kind === "tournament";
  return (
    <Link to={tournament ? "/turnuvalar" : "/etkinlikler"} className="panel block space-y-1 p-4 hover:border-primary" data-testid="event-card">
      <span className={LABEL}>{tournament ? "Turnuva" : "Etkinlik"}{event.game ? ` · ${event.game}` : ""}</span>
      <span className="block truncate font-bold">{event.title}</span>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden="true" />{dateFormat.format(new Date(event.starts_at))}</span>
        <span className="flex items-center gap-1"><Users className="size-3.5" aria-hidden="true" />{event.count}{event.max_players ? ` / ${event.max_players}` : ""} katılımcı</span>
      </span>
    </Link>
  );
}

function PlayerCard({ player }: { player: PlayerView }) {
  return (
    <div className="panel grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4" data-testid="player-card">
      <Link to="/u/$username" params={{ username: player.username }} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 hover:text-primary">
        <UserAvatar person={player} className="size-12" />
        <span className="min-w-0">
          <span className={LABEL}>Önerilen oyuncu</span>
          <span className="flex min-w-0 items-center gap-1 font-bold"><span className="truncate">{player.display_name || player.username}</span><UserBadges userId={player.id} /></span>
          <span className="block truncate text-xs text-muted-foreground">@{player.username}</span>
        </span>
      </Link>
      <FollowButton targetId={player.id} following={player.followedByMe} />
    </div>
  );
}

/** Home "Keşfet": posts mixed with game rooms, events, broadcasts and players to follow. */
export function DiscoverFeed({ game }: { game: string }) {
  const me = useMe();
  const posts = useQuery(postsQuery(me.id, { scope: "all", game }));
  const rooms = useQuery(gameRoomsQuery);
  const events = useQuery(eventsQuery(me.id, "event"));
  const tournaments = useQuery(eventsQuery(me.id, "tournament"));
  const streams = useQuery(liveStreamsQuery);
  const players = useQuery(playersQuery(me.id, ""));

  if (posts.isPending) return <ListSkeleton />;
  if (posts.isError) return <LoadError onRetry={() => void posts.refetch()} />;
  const items = mixDiscover<Item>(
    posts.data.map((post) => ({ kind: "post", key: `p${post.id}`, post })),
    [
      (streams.data ?? []).map((stream) => ({ kind: "stream", key: `s${stream.user_id}`, stream })),
      (rooms.data ?? []).map((room) => ({ kind: "room", key: `r${room.id}`, room })),
      [...(events.data ?? []), ...(tournaments.data ?? [])].slice(0, 8).map((event) => ({ kind: "event", key: `e${event.id}`, event })),
      (players.data ?? []).filter((p) => !p.followedByMe).slice(0, 8).map((player) => ({ kind: "player", key: `u${player.id}`, player })),
    ],
  );
  if (items.length === 0) return <EmptyState icon={Compass} title="Keşfedilecek bir şey yok" text="Gönderiler, oyun odaları, etkinlikler ve yayınlar paylaşıldıkça burada görünür." />;
  return (
    <div className="space-y-4">
      {items.map((item) =>
        item.kind === "post" ? <PostCard key={item.key} post={item.post} />
        : item.kind === "room" ? <GameRoomCard key={item.key} room={item.room} />
        : item.kind === "event" ? <EventCard key={item.key} event={item.event} />
        : item.kind === "stream" ? <StreamCard key={item.key} stream={item.stream} />
        : <PlayerCard key={item.key} player={item.player} />,
      )}
    </div>
  );
}

/** Home "Canlı": every broadcast shared right now. */
export function LiveFeed() {
  const streams = useQuery({ ...liveStreamsQuery, refetchInterval: 60_000 });
  if (streams.isPending) return <ListSkeleton rows={2} />;
  if (streams.isError) return <LoadError onRetry={() => void streams.refetch()} />;
  const list = streams.data.filter((s) => s.profiles);
  if (list.length === 0) {
    return (
      <EmptyState icon={Radio} title="Şu an paylaşılan yayın yok" text="Yayınını Ortak Yayın’dan paylaştığında burada görünür.">
        <Button asChild className="rounded-full font-bold"><Link to="/canli-yayin">Yayın paylaş</Link></Button>
      </EmptyState>
    );
  }
  return <div className="space-y-3">{list.map((stream) => <StreamCard key={stream.user_id} stream={stream} />)}</div>;
}
