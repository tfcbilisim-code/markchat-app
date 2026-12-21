import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Copy, DoorOpen, ExternalLink, Flame, MoreVertical, Share2, Trash2, User, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import amongUs from "@/assets/games/logo-among-us.png.asset.json";
import brawlStars from "@/assets/games/logo-brawl-stars.png.asset.json";
import clashRoyale from "@/assets/games/logo-clash-royale.png.asset.json";
import cs2 from "@/assets/games/logo-cs2.png.asset.json";
import lol from "@/assets/games/logo-lol.png.asset.json";
import minecraft from "@/assets/games/logo-minecraft.png.asset.json";
import clashOfClans from "@/assets/games/logo-clash-of-clans.png.asset.json";
import gachaLife from "@/assets/games/logo-gacha-life.png.asset.json";
import irl from "@/assets/games/logo-irl.png.asset.json";
import mobileLegends from "@/assets/games/logo-mobile-legends.png.asset.json";
import pubgMobile from "@/assets/games/logo-pubg-mobile.png.asset.json";
import roblox from "@/assets/games/logo-roblox.png.asset.json";
import valorant from "@/assets/games/logo-valorant.png.asset.json";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { removeGameRoom, type GameRoomView } from "@/lib/data";
import { isInfoGame, isLocalAddress, minecraftJoinUrl, robloxUrl, ROOM_COPY, roomClock, roomInfoLink, xboxProfileUrl, type RoomGame } from "@/lib/game-rooms";
import { cn } from "@/lib/utils";

import { FEED_ACTION, FEED_PROMPT, FeedCardHead, LiveBadge, ShareButton, shareLink } from "./feed-card";
import { useMe } from "./use-me";
import { useMediaUrl, UserAvatar } from "./user-avatar";

const TILES: Record<RoomGame, { url: string }> = { minecraft, roblox, among_us: amongUs, brawl_stars: brawlStars, cs2, valorant, lol, pubg_mobile: pubgMobile, mobile_legends: mobileLegends, clash_royale: clashRoyale, clash_of_clans: clashOfClans, gacha_life: gachaLife, irl };

const LOGO_BY_NAME: Record<string, RoomGame> = {
  "Minecraft": "minecraft", "Brawl Stars": "brawl_stars", "Counter-Strike 2": "cs2", "Valorant": "valorant", "League of Legends": "lol", "Roblox": "roblox",
  "Among Us": "among_us", "PUBG Mobile": "pubg_mobile", "Mobile Legends": "mobile_legends", "Clash Royale": "clash_royale", "Clash of Clans": "clash_of_clans",
};
/** The logo of a game from the games list, or null when the owner has not supplied one yet. */
export function gameLogoUrl(name: string): string | null {
  const game = LOGO_BY_NAME[name];
  return game ? TILES[game].url : null;
}

export function GameTile({ game, className }: { game: RoomGame; className?: string }) {
  return <img src={TILES[game].url} alt="" aria-hidden="true" width={256} height={256} loading="lazy" className={cn("aspect-square w-20 shrink-0 object-contain", className)} />;
}

function copy(text: string, done: string) {
  void navigator.clipboard.writeText(text).then(() => toast.success(done), () => toast.error("Kopyalanamadı"));
}

/** Popularity (flame) and visitor count of a room. */
export function RoomStats({ room, className }: { room: Pick<GameRoomView, "popularity" | "visitors">; className?: string }) {
  return (
    <span className={cn("flex items-center gap-3 text-xs font-bold", className)}>
      <span className="flex items-center gap-1" aria-label={`Popülerlik ${room.popularity}`}><Flame className="size-4 text-primary" aria-hidden="true" />{room.popularity.toLocaleString("tr-TR")}</span>
      <span className="flex items-center gap-1" aria-label={`${room.visitors} ziyaretçi`}><User className="size-4" aria-hidden="true" />{room.visitors.toLocaleString("tr-TR")}</span>
    </span>
  );
}

/** True when the room carries something to join the game with. */
export function roomHasJoin(room: GameRoomView): boolean {
  return Boolean(room.target || room.gamertag);
}

/** How to join the game of a room: the address, code or link and its buttons. */
export function RoomJoin({ room }: { room: GameRoomView }) {
  const game = room.game as RoomGame;
  const link = isInfoGame(game) ? roomInfoLink(room.target) : null;
  if (!roomHasJoin(room)) return null;
  return (
    <div className="space-y-3">
      {game === "among_us" ? (
        <p className="rounded-lg bg-secondary py-2 text-center font-mono text-2xl font-bold tracking-[0.3em]">{room.target}</p>
      ) : isInfoGame(game) ? (
        <p className="select-all break-all rounded-lg bg-secondary px-3 py-2 text-sm font-semibold">{room.target}</p>
      ) : game === "minecraft" && room.target ? (
        <p className="truncate rounded-lg bg-secondary px-3 py-2 font-mono text-sm">{room.target}</p>
      ) : null}
      {game === "minecraft" && room.gamertag ? (
        <div className="space-y-1 rounded-lg bg-secondary px-3 py-2">
          <p className="text-xs text-muted-foreground">Microsoft (Xbox) oyuncu etiketi</p>
          <p className="select-all break-all font-bold">{room.gamertag}</p>
          <p className="text-xs text-muted-foreground">Önce Xbox’ta arkadaş ekle, sonra Minecraft’ı açıp Arkadaşlar sekmesinden dünyasına katıl.</p>
        </div>
      ) : null}
      {game === "minecraft" && isLocalAddress(room.target) ? <p className="text-xs text-muted-foreground">Bu yerel bir adres: yalnızca odayı açan oyuncuyla aynı Wi-Fi’deysen bağlanırsın.</p> : null}
      <div className="flex flex-wrap gap-2">
        {game === "minecraft" ? (
          <>
            {room.gamertag ? <Button asChild size="sm"><a href={xboxProfileUrl(room.gamertag)} target="_blank" rel="noopener noreferrer"><UserPlus />Xbox’ta arkadaş ekle</a></Button> : null}
            <Button asChild size="sm" variant={room.gamertag ? "secondary" : "default"}><a href={room.target ? minecraftJoinUrl(room.title, room.target) : "minecraft://"}>{room.target ? "Minecraft’ta aç" : "Minecraft’ı aç"}</a></Button>
            {room.target ? <Button size="sm" variant="secondary" onClick={() => copy(room.target, "Sunucu adresi kopyalandı")}><Copy />Adresi kopyala</Button> : null}
          </>
        ) : game === "among_us" ? (
          <Button size="sm" onClick={() => copy(room.target, "Oda kodu kopyalandı")}><Copy />Kodu kopyala</Button>
        ) : isInfoGame(game) ? (
          <>
            {link ? <Button asChild size="sm"><a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink />Bağlantıyı aç</a></Button> : null}
            <Button size="sm" variant={link ? "secondary" : "default"} onClick={() => copy(room.target, "Oda bilgisi kopyalandı")}><Copy />Kopyala</Button>
          </>
        ) : (
          <Button asChild size="sm"><a href={robloxUrl(room.target)} target="_blank" rel="noopener noreferrer"><ExternalLink />Roblox’ta aç</a></Button>
        )}
      </div>
    </div>
  );
}

/** One shared room in a list: the game, the host, its popularity and the way in. */
export function GameRoomCard({ room }: { room: GameRoomView }) {
  const me = useMe();
  const client = useQueryClient();
  const game = room.game as RoomGame;
  const host = room.profiles;
  const remove = useMutation({
    mutationFn: () => removeGameRoom(room.id),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["game-rooms"] }); toast.success("Oda kaldırıldı."); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <article className="panel space-y-3 p-4" data-testid="game-room">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <GameTile game={game} className="w-14" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-primary">{ROOM_COPY[game].label} odası</p>
          <h3 className="truncate font-bold">{room.title}</h3>
          {host ? (
            <Link to="/u/$username" params={{ username: host.username }} className="mt-1 flex min-w-0 items-center gap-2 text-xs text-muted-foreground hover:text-primary">
              <UserAvatar person={host} className="size-5" />
              <span className="truncate">{host.username}</span>
            </Link>
          ) : null}
        </div>
      </div>
      <RoomStats room={room} className="text-muted-foreground" />
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm"><Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }}><DoorOpen />Odaya gir</Link></Button>
        {room.host_id === me.id ? <Button size="sm" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate()}><Trash2 />Kaldır</Button> : null}
      </div>
    </article>
  );
}

/** How long a room has been open, ticking every second, for a room's picture. */
export function RoomTimer({ createdAt, className }: { createdAt: string; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (now === null) return null;
  return <span role="timer" aria-label="Odanın açık kalma süresi" className={cn("rounded bg-background/70 px-1.5 py-0.5 text-sm font-extrabold italic tabular-nums", className)}>{roomClock(createdAt, now)}</span>;
}

/** The picture of a room: its poster, or the blurred game logo with the logo on top. */
export function RoomPicture({ room }: { room: GameRoomView }) {
  const game = room.game as RoomGame;
  const poster = useMediaUrl(room.poster_path);
  if (poster) return <img src={poster} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover" />;
  return (
    <>
      <GameTile game={game} className="absolute inset-0 -z-20 aspect-auto h-full w-full scale-150 object-cover blur-md" />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-background/45" />
    </>
  );
}

/** A live room in the feed, in the same card shape as a post: host row, picture, title, a way to write and the actions. */
export function RoomFeedCard({ room }: { room: GameRoomView }) {
  const me = useMe();
  const client = useQueryClient();
  const game = room.game as RoomGame;
  const host = room.profiles;
  const path = `/oda/${room.id}`;
  const remove = useMutation({
    mutationFn: () => removeGameRoom(room.id),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["game-rooms"] }); toast.success("Oda kaldırıldı."); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <article className="panel lazy-paint overflow-hidden" data-testid="room-feed-card">
      {host ? (
        <FeedCardHead
          person={host}
          subtitle={<><span className="font-semibold text-primary">Şimdi canlıda</span> · {ROOM_COPY[game].label}</>}
          menu={
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="rounded-full" aria-label="Oda seçenekleri"><MoreVertical /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => void shareLink(room.title, path)}><Share2 /> Paylaş</DropdownMenuItem>
                {room.host_id === me.id ? <DropdownMenuItem className="text-destructive focus:text-destructive" disabled={remove.isPending} onSelect={() => remove.mutate()}><Trash2 /> Odayı kaldır</DropdownMenuItem> : null}
              </DropdownMenuContent>
            </DropdownMenu>
          }
        />
      ) : null}
      <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} aria-label={`${room.title}, ${ROOM_COPY[game].label} odasına gir`} className="relative isolate mt-3 flex aspect-video items-center justify-center overflow-hidden bg-muted">
        <RoomPicture room={room} />
        {room.poster_path ? null : <GameTile game={game} className="w-24" />}
        <LiveBadge className="absolute left-3 top-3" />
        <RoomTimer createdAt={room.created_at} className="absolute left-1/2 top-3 -translate-x-1/2" />
      </Link>
      <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} className="block break-words px-4 pt-3 text-[15px] font-semibold leading-relaxed sm:px-5">{room.title}</Link>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 px-4 pt-3 sm:px-5">
        <UserAvatar person={me} className="size-9 text-xs" />
        <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} className={FEED_PROMPT}><span className="truncate">Odaya selam yaz…</span></Link>
      </div>
      <div className="mt-3 grid grid-cols-3 items-center border-t border-border px-2 py-1">
        <RoomStats room={room} className="justify-center text-muted-foreground" />
        <ShareButton title={room.title} path={path} />
        <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} className={cn(FEED_ACTION, "text-primary")}><DoorOpen className="size-5" aria-hidden="true" />Odaya gir</Link>
      </div>
    </article>
  );
}
