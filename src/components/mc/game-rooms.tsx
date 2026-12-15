import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Copy, DoorOpen, ExternalLink, Flame, Trash2, User, UserPlus } from "lucide-react";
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
import { removeGameRoom, type GameRoomView } from "@/lib/data";
import { isInfoGame, isLocalAddress, minecraftJoinUrl, robloxUrl, ROOM_COPY, roomInfoLink, xboxProfileUrl, type RoomGame } from "@/lib/game-rooms";
import { cn } from "@/lib/utils";

import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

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
