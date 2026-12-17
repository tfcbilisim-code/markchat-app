import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Play, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import banner from "@/assets/home/yeni-yil-koyu.jpg.asset.json";
import { gameRoomsQuery, onlinePlayersQuery, videoPostsQuery, type GameRoomView } from "@/lib/data";
import { openComposer } from "@/lib/compose";
import { decorationById } from "@/lib/decorations";
import { frameById } from "@/lib/frames";
import { ROOM_COPY, type RoomGame } from "@/lib/game-rooms";
import { isOnline } from "@/lib/presence";
import { shopBadgeById } from "@/lib/shop-items";

import { GameTile, RoomStats } from "./game-rooms";
import { SidebarIcon } from "./sidebar-icon";
import { useMe } from "./use-me";
import { MediaImage, useMediaUrl, UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";

const TILE = "flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-white/25 bg-black/35 px-2 py-3 text-center text-sm font-semibold leading-tight text-white backdrop-blur-[2px]";
const PILL = "inline-flex min-w-0 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-bold shadow-tile";

/** The new-year banner: one decoration, one frame and one badge from the owner's set, each opening its market tab. */
function NewYearBanner() {
  const decoration = decorationById(24);
  const frame = frameById(29);
  const badge = shopBadgeById(1);
  if (!decoration || !frame || !badge) return null;
  return (
    <section aria-labelledby="yeni-yil-baslik" className="space-y-2">
      <div className="relative isolate overflow-hidden rounded-3xl border border-white/20 p-4">
        <img src={banner.url} alt="" width={1280} height={549} fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover" />
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-black/30" />
        <h2 id="yeni-yil-baslik" className="text-base font-extrabold leading-tight text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">Mark Chat’te Yeni Yıl Dekorasyonlarını İncele!</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Link to="/magaza" search={{ bolum: "dekorasyonlar" }} className={TILE}><img src={decoration.url} alt="" className="size-16 object-contain" />Yeni Yıl Profil Dekorasyonu</Link>
          <Link to="/magaza" search={{ bolum: "cerceveler" }} className={TILE}><img src={frame.url} alt="" className="size-16 object-contain" />Yeni Yıl Profil Çerçevesi</Link>
          <Link to="/magaza" search={{ bolum: "rozetler" }} className={TILE}><img src={badge.url} alt="" className="size-16 object-contain" />Yeni Yıl Rozeti</Link>
        </div>
      </div>
      <Link to="/magaza" className="inline-flex rounded-lg bg-primary px-3 py-1.5 text-sm font-extrabold text-primary-foreground">Markete Göz At!</Link>
    </section>
  );
}

type Person = { id: string; username: string; display_name: string; avatar_url: string | null; avatar_frame?: number | null; profile_decoration?: number | null; cover_url: string | null };

function PlayerTile({ person, online }: { person: Person; online: boolean }) {
  const cover = useMediaUrl(person.cover_url);
  const name = person.username;
  return (
    <Link to="/u/$username" params={{ username: person.username }} search={{ tab: "hakkinda" }} aria-label={`${name} profili${online ? ", çevrim içi" : ""}`} className="relative block w-[5.5rem] shrink-0">
      <span className="relative isolate flex h-24 flex-col items-center justify-end overflow-hidden rounded-2xl bg-card pb-1.5 shadow-tile">
        {cover ? <img src={cover} alt="" loading="lazy" className="absolute inset-x-0 top-0 -z-10 h-14 w-full object-cover" /> : null}
        <UserAvatar person={person} className="size-11 text-xs" />
        <span className="mt-1.5 flex w-full items-center justify-center gap-1 px-1 text-xs"><span className="truncate">{person.username}</span><UserBadges userId={person.id} /></span>
      </span>
      {online ? <span aria-hidden="true" className="absolute -right-0.5 -top-1 size-3.5 rounded-full border-2 border-background bg-online" /> : null}
    </Link>
  );
}

/** Players who are in the app right now, the signed-in player first. */
function OnlinePlayers() {
  const me = useMe();
  const online = useQuery(onlinePlayersQuery(me.id));
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), [online.dataUpdatedAt]);
  const others = (online.data ?? []).filter((p) => now !== null && isOnline(p.last_seen_at, now));
  return (
    <section aria-label="Çevrim içi oyuncular" className="space-y-2">
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 pt-2 lg:mx-0 lg:px-0">
        {me.is_guest ? null : <PlayerTile person={me} online />}
        {others.map((p) => <PlayerTile key={p.id} person={p} online />)}
      </div>
      {online.isSuccess && others.length === 0 ? <p className="text-xs text-muted-foreground">Şu an senden başka çevrim içi oyuncu yok.</p> : null}
    </section>
  );
}

/** The greeting band: opens the composer for a normal post or a Minecraft world/mod share. */
function Greeting() {
  const me = useMe();
  return (
    <section aria-label="Paylaş" className="-mx-4 space-y-3 bg-greeting px-4 py-4 lg:mx-0 lg:rounded-2xl">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <UserAvatar person={me} className="size-14 text-lg" />
        <button type="button" onClick={() => openComposer("post")} className="h-12 w-full rounded-full border border-border bg-background px-5 text-left text-base text-muted-foreground shadow-sm">Merhaba! Nasılsınız?</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => openComposer("minecraft")} className={`${PILL} pl-1.5`}><SidebarIcon name="menu-minecraft" className="size-8" /><span className="truncate">MCPE Mod/Dünyası Paylaş</span></button>
        <button type="button" onClick={() => openComposer("post")} className={PILL}>Gönderi Paylaş</button>
      </div>
    </section>
  );
}

/** "Keşfette İzle": feed videos as tall covers; tapping one opens the swipe viewer at that video. */
function HomeVideos() {
  const me = useMe();
  const videos = useQuery(videoPostsQuery(me.id));
  return (
    <section aria-labelledby="kesfette-izle" className="space-y-3" data-testid="home-videos">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="kesfette-izle" className="truncate text-lg font-extrabold">Keşfette İzle</h2>
        <button type="button" onClick={() => openComposer("video")} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground"><Plus className="size-4" aria-hidden="true" />Video ekle</button>
      </div>
      {videos.isPending ? (
        <div className="h-40 animate-pulse rounded-md bg-card" aria-hidden="true" />
      ) : videos.isError ? (
        <p className="text-sm text-muted-foreground">Videolar yüklenemedi.</p>
      ) : videos.data.length === 0 ? (
        <p className="rounded-xl bg-card px-4 py-4 text-sm text-muted-foreground">Henüz akış videosu yok. “Video ekle” ile ilk videoyu sen paylaş.</p>
      ) : (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 lg:mx-0 lg:px-0">
          {videos.data.slice(0, 12).map((post) => (
            <Link key={post.id} to="/videolar" search={{ v: post.id }} aria-label={`${post.author.username} videosunu izle`} data-testid="home-video" className="block w-[30%] min-w-28 max-w-40 shrink-0">
              <span className="relative isolate block aspect-[2/3] overflow-hidden rounded-xl bg-card shadow-tile">
                {post.imagePath ? <MediaImage path={post.imagePath} alt="" className="size-full object-cover" /> : <Play className="absolute inset-0 m-auto size-8 text-muted-foreground" aria-hidden="true" />}
                {post.content ? <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/85 to-transparent px-2 pb-2 pt-8 text-sm font-extrabold text-white">{post.content}</span> : null}
              </span>
              <span className="mt-1.5 flex min-w-0 items-center gap-1.5">
                <UserAvatar person={post.author} className="size-6 shrink-0 text-[10px]" />
                <span className="truncate text-xs text-muted-foreground">@{post.author.username}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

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

/** Open game rooms, two per row, under the video strip. */
function Rooms() {
  const rooms = useQuery(gameRoomsQuery);
  return (
    <section aria-labelledby="odalar-baslik" className="space-y-3">
      <h2 id="odalar-baslik" className="sr-only">Oyun odaları</h2>
      {rooms.isPending ? (
        <div className="h-36 animate-pulse rounded-lg bg-card" aria-hidden="true" />
      ) : rooms.isError ? (
        <p className="text-sm text-muted-foreground">Oyun odaları yüklenemedi.</p>
      ) : rooms.data.length === 0 ? (
        <p className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-card px-4 py-3 text-sm text-muted-foreground">
          <span>Şu an açık oyun odası yok.</span>
          <Link to="/oyun-odalari" className="rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">Oda aç</Link>
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 pt-1">{rooms.data.slice(0, 8).map((room) => <RoomTile key={room.id} room={room} />)}</div>
      )}
    </section>
  );
}

/** Everything above the posts on the home screen, in the owner's reference order. */
export function HomeTop() {
  return (
    <div className="space-y-4">
      <NewYearBanner />
      <OnlinePlayers />
      <Greeting />
      <HomeVideos />
      <Rooms />
    </div>
  );
}
