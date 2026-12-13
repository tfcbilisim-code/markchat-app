import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import banner from "@/assets/home/yeni-yil-koyu.jpg.asset.json";
import { gameRoomsQuery, onlinePlayersQuery, type GameRoomView } from "@/lib/data";
import { openComposer } from "@/lib/compose";
import { decorationById } from "@/lib/decorations";
import { frameById } from "@/lib/frames";
import { ROOM_COPY, type RoomGame } from "@/lib/game-rooms";
import { isOnline } from "@/lib/presence";
import { shopBadgeById } from "@/lib/shop-items";

import { GameTile } from "./game-rooms";
import { SidebarIcon } from "./sidebar-icon";
import { useMe } from "./use-me";
import { useMediaUrl, UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";

const TILE = "flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-white/25 bg-black/35 px-2 py-3 text-center text-sm font-semibold leading-tight text-white backdrop-blur-[2px]";
const PILL = "inline-flex min-w-0 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-bold shadow-sm";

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
  const name = person.display_name || person.username;
  return (
    <Link to="/u/$username" params={{ username: person.username }} search={{ tab: "hakkinda" }} aria-label={`${name} profili${online ? ", çevrim içi" : ""}`} className="relative block w-[5.5rem] shrink-0">
      <span className="relative isolate flex h-24 flex-col items-center justify-end overflow-hidden rounded-2xl bg-card pb-1.5">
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
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 pt-2 lg:mx-0 lg:px-0">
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

function WorldTile({ room }: { room: GameRoomView }) {
  const game = room.game as RoomGame;
  const host = room.profiles;
  return (
    <Link to="/oyun-odalari" search={{ oyun: game }} data-testid="world-tile" className="grid w-56 shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-white/20 bg-background/80 p-3">
      <GameTile game={game} className="w-12" />
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold text-primary">{ROOM_COPY[game].label}</span>
        <span className="block truncate text-sm font-bold">{room.title}</span>
        {host ? <span className="block truncate text-xs text-muted-foreground">{host.display_name || host.username}</span> : null}
      </span>
    </Link>
  );
}

/** The green band: multiplayer worlds (open game rooms) that can be joined now. */
function Worlds() {
  const rooms = useQuery(gameRoomsQuery);
  return (
    <section aria-labelledby="dunyalar-baslik" className="-mx-4 space-y-3 bg-worlds px-4 py-4 lg:mx-0 lg:rounded-2xl">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="dunyalar-baslik" className="truncate text-base font-extrabold">Çok Oyunculu Dünyalar</h2>
        <Link to="/oyun-odalari" className="rounded-full bg-background/80 px-3 py-1 text-xs font-bold">Dünyanı aç</Link>
      </div>
      {rooms.isPending ? (
        <div className="h-[4.5rem] animate-pulse rounded-2xl bg-background/50" aria-hidden="true" />
      ) : rooms.isError ? (
        <p className="text-sm">Dünyalar yüklenemedi.</p>
      ) : rooms.data.length === 0 ? (
        <p className="rounded-2xl bg-background/70 px-4 py-4 text-sm text-foreground/85">Şu an açık dünya yok. Minecraft, Among Us veya Roblox dünyanı ilk sen aç.</p>
      ) : (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">{rooms.data.map((room) => <WorldTile key={room.id} room={room} />)}</div>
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
      <Worlds />
    </div>
  );
}
