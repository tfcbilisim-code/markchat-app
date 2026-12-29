import { useQuery } from "@tanstack/react-query";
import { TileStripSkeleton } from "./skeletons";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { gameRoomsQuery, type GameRoomView } from "@/lib/data";
import { ROOM_COPY, type RoomGame } from "@/lib/game-rooms";
import { isGuestMode } from "@/lib/guest-access";

import { LiveBadge } from "./feed-card";
import { GameTile, RoomPicture, RoomStats } from "./game-rooms";
import { useMediaUrl, UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";

/** One open game room as a home card: its poster (or blurred game art), the game tile, the host, the title and its popularity. */
export function RoomTile({ room }: { room: GameRoomView }) {
  const game = room.game as RoomGame;
  const host = room.profiles;
  const poster = useMediaUrl(room.poster_path);
  return (
    <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} data-testid="world-tile" aria-label={`${room.title}, ${ROOM_COPY[game].label} odası`} className="relative block min-w-0">
      <span className="block overflow-hidden rounded-lg bg-card shadow-tile">
        <span className="relative isolate block h-24 overflow-hidden">
          {poster ? <img src={poster} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover" /> : <GameTile game={game} className="absolute inset-0 -z-20 aspect-auto h-full w-full scale-150 object-cover blur-md" />}
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-background/45" />
          <GameTile game={game} className="absolute right-2 top-2 w-10" />
          {host ? (
            <span className="absolute inset-x-2 bottom-1.5 flex min-w-0 items-center gap-2">
              <UserAvatar person={host} className="size-10 shrink-0 text-xs" />
              <span className="truncate text-sm font-bold">{host.username}</span>
              <UserBadges userId={host.id} />
            </span>
          ) : null}
        </span>
        <span className="block px-2.5 py-2">
          <span className="block truncate text-sm font-extrabold">{room.title}</span>
          <RoomStats room={room} className="mt-1 text-muted-foreground" />
        </span>
      </span>
      <span aria-hidden="true" className="absolute -right-1 -top-1 size-3 rounded-full bg-destructive" />
    </Link>
  );
}

/** One live room in the strip at the top of the home screen: its picture, the live mark, the host and the host's name. */
function LiveRoomTile({ room }: { room: GameRoomView }) {
  const game = room.game as RoomGame;
  const host = room.profiles;
  return (
    <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} data-testid="live-room" aria-label={`${room.title}, ${ROOM_COPY[game].label} odası`} className="block w-28 shrink-0">
      <span className="relative isolate flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted shadow-tile">
        <RoomPicture room={room} />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-background/90 to-transparent" />
        <LiveBadge className="absolute left-1.5 top-1.5" />
        {host ? <UserAvatar person={host} className="size-11 text-xs" /> : <GameTile game={game} className="w-11" />}
        <span className="absolute inset-x-1.5 bottom-1.5 truncate text-center text-xs font-semibold">{host?.username ?? room.title}</span>
      </span>
    </Link>
  );
}

/** Everything above the feed on the home screen: the strip of live game rooms, most popular first. */
export function HomeTop() {
  const guest = isGuestMode();
  const rooms = useQuery({ ...gameRoomsQuery, enabled: !guest });
  return (
    <section aria-labelledby="canli-odalar" data-testid="live-rooms">
      <h2 id="canli-odalar" className="sr-only">Canlı oyun odaları</h2>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 pt-1 lg:mx-0 lg:px-0">
        <Link to="/oyun-odalari" aria-label="Oyun odası aç" className="flex aspect-square w-28 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border text-xs font-semibold text-muted-foreground hover:border-primary hover:text-primary">
          <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><Plus className="size-5" aria-hidden="true" /></span>
         {guest || rooms.isPending ? (
        </Link>
        {rooms.isPending ? (
          <TileStripSkeleton />
        ) : rooms.isError ? (
          <p className="self-center text-sm text-muted-foreground">Oyun odaları yüklenemedi.</p>
        ) : rooms.data.length === 0 ? (
          <p className="self-center text-sm text-muted-foreground">Şu an canlı oyun odası yok.</p>
        ) : rooms.data.slice(0, 20).map((room) => <LiveRoomTile key={room.id} room={room} />)}
      </div>
    </section>
  );
}
