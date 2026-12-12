import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock, Compass, Play, Users } from "lucide-react";

import { eventsQuery, gameRoomsQuery, playersQuery, postsQuery, videoPostsQuery, type EventView, type GameRoomView, type PlayerView, type PostView } from "@/lib/data";
import { mixDiscover } from "@/lib/discover";

import { EmptyState, ListSkeleton, LoadError } from "./empty-state";
import { FollowButton } from "./follow-button";
import { GameRoomCard } from "./game-rooms";
import { PostCard } from "./post-card";
import { useMe } from "./use-me";
import { MediaImage, UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";

type Item =
  | { kind: "post"; key: string; post: PostView }
  | { kind: "room"; key: string; room: GameRoomView }
  | { kind: "event"; key: string; event: EventView }
  | { kind: "player"; key: string; player: PlayerView };

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" });
const LABEL = "text-xs font-semibold text-primary";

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

/** Video posts as tall covers; tapping one opens the swipe viewer at that video. */
function VideoStrip() {
  const me = useMe();
  const videos = useQuery(videoPostsQuery(me.id));
  if (!videos.data || videos.data.length === 0) return null;
  return (
    <section aria-labelledby="kesfet-videolar" className="space-y-2" data-testid="video-strip">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="kesfet-videolar" className="font-bold">Videolar</h2>
        <Link to="/videolar" className="text-sm font-semibold text-primary">Kaydırarak izle</Link>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {videos.data.slice(0, 12).map((post) => {
          const name = post.author.display_name || post.author.username;
          return (
            <Link key={post.id} to="/videolar" search={{ v: post.id }} aria-label={`${name} videosunu izle`} className="relative aspect-[9/16] w-28 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
              {post.imagePath ? <MediaImage path={post.imagePath} alt="" className="size-full object-cover" /> : null}
              <span className="absolute inset-0 flex items-center justify-center"><span className="flex size-10 items-center justify-center rounded-full bg-background/80 text-foreground"><Play className="size-5 fill-current" /></span></span>
              <span className="absolute inset-x-0 bottom-0 truncate bg-background/75 px-2 py-1 text-xs font-semibold">{name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** Home "Keşfet": posts mixed with game rooms, events and players to follow. */
export function DiscoverFeed({ game }: { game: string }) {
  const me = useMe();
  const posts = useQuery(postsQuery(me.id, { scope: "all", game }));
  const rooms = useQuery(gameRoomsQuery);
  const events = useQuery(eventsQuery(me.id, "event"));
  const tournaments = useQuery(eventsQuery(me.id, "tournament"));
  const players = useQuery(playersQuery(me.id, ""));

  if (posts.isPending) return <ListSkeleton />;
  if (posts.isError) return <LoadError onRetry={() => void posts.refetch()} />;
  const items = mixDiscover<Item>(
    posts.data.map((post) => ({ kind: "post", key: `p${post.id}`, post })),
    [
      (rooms.data ?? []).map((room) => ({ kind: "room", key: `r${room.id}`, room })),
      [...(events.data ?? []), ...(tournaments.data ?? [])].slice(0, 8).map((event) => ({ kind: "event", key: `e${event.id}`, event })),
      (players.data ?? []).filter((p) => !p.followedByMe).slice(0, 8).map((player) => ({ kind: "player", key: `u${player.id}`, player })),
    ],
  );
  return (
    <div className="space-y-4">
      <VideoStrip />
      {items.length === 0 ? <EmptyState icon={Compass} title="Keşfedilecek bir şey yok" text="Gönderiler, oyun odaları ve etkinlikler paylaşıldıkça burada görünür." /> : null}
      {items.map((item) =>
        item.kind === "post" ? <PostCard key={item.key} post={item.post} />
        : item.kind === "room" ? <GameRoomCard key={item.key} room={item.room} />
        : item.kind === "event" ? <EventCard key={item.key} event={item.event} />
        : <PlayerCard key={item.key} player={item.player} />,
      )}
    </div>
  );
}
