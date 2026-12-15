import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Gamepad2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/mc/empty-state";
import { GameRoomCard, GameTile } from "@/components/mc/game-rooms";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gameRoomsQuery, shareGameRoom } from "@/lib/data";
import { isInfoGame, ROOM_COPY, ROOM_GAMES, roomShareSchema, type RoomGame } from "@/lib/game-rooms";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/oyun-odalari")({
  validateSearch: z.object({ oyun: z.string().optional() }),
  head: () => pageHead("Oyun Odaları", "İstediğin oyunu seç, odanı paylaş, arkadaşların MarkChat’ten oyununa katılsın."),
  loader: ({ context }) => context.queryClient.ensureQueryData(gameRoomsQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: GameRoomsPage,
});

function GameRoomsPage() {
  const me = useMe();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { oyun } = Route.useSearch();
  const game: RoomGame = ROOM_GAMES.find((g) => g === oyun) ?? "minecraft";
  const copy = ROOM_COPY[game];
  const { data: rooms } = useSuspenseQuery(gameRoomsQuery);
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("");
  const [gamertag, setGamertag] = useState("");
  const share = useMutation({
    mutationFn: async () => {
      const parsed = roomShareSchema.safeParse({ game, title, value, gamertag });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Bilgileri kontrol et.");
      return shareGameRoom(me.id, { game, title, value, gamertag });
    },
    onSuccess: async (roomId) => { await client.invalidateQueries({ queryKey: ["game-rooms"] }); setTitle(""); setValue(""); setGamertag(""); toast.success("Odan açıldı."); await navigate({ to: "/oda/$roomId", params: { roomId }, search: { sekme: "sohbet" } }); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Oyun Odaları</h1>
        <p className="text-sm text-muted-foreground">Oyununu seç, odanı aç; odana ne kadar çok kişi gelirse o kadar üstte görünür.</p>
      </header>
      <div className="grid grid-cols-5 gap-2" role="tablist" aria-label="Oyun">
        {ROOM_GAMES.map((g) => (
          <Link key={g} to="/oyun-odalari" search={{ oyun: g }} replace role="tab" aria-selected={g === game} aria-label={ROOM_COPY[g].label} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 p-1.5 text-[11px] font-bold leading-tight", g === game ? "border-primary bg-card text-primary" : "border-transparent text-muted-foreground")}>
            <GameTile game={g} className="w-full" />
            <span className="line-clamp-2 w-full text-center">{ROOM_COPY[g].label}</span>
          </Link>
        ))}
      </div>
      <form className="panel space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); share.mutate(); }}>
        <h2 className="font-bold">{copy.label} odası aç</h2>
        <p className="text-sm text-muted-foreground">{copy.help}</p>
        <div className="space-y-2"><Label htmlFor="room-title">Oda başlığı</Label><Input id="room-title" value={title} maxLength={80} required disabled={share.isPending} onChange={(e) => setTitle(e.target.value)} placeholder="Gelecek gelsin!" /></div>
        {game === "minecraft" ? <div className="space-y-2"><Label htmlFor="room-gamertag">Microsoft (Xbox) oyuncu etiketin</Label><Input id="room-gamertag" value={gamertag} maxLength={24} disabled={share.isPending} onChange={(e) => setGamertag(e.target.value)} placeholder="OyuncuAdin" autoCapitalize="none" autoCorrect="off" /></div> : null}
        <div className="space-y-2"><Label htmlFor="room-value">{game === "minecraft" ? "Sunucu adresi (isteğe bağlı)" : isInfoGame(game) ? `${copy.field} (isteğe bağlı)` : copy.field}</Label><Input id="room-value" value={value} required={game === "among_us" || game === "roblox"} disabled={share.isPending} onChange={(e) => setValue(e.target.value)} placeholder={copy.placeholder} autoCapitalize="none" autoCorrect="off" /></div>
        <Button type="submit" disabled={share.isPending}>{share.isPending ? "Açılıyor…" : "Odayı aç"}</Button>
        <p className="text-xs text-muted-foreground">Oda 6 saat açık kalır; içinde sohbet, 5 kişilik sesli sohbet ve hediye olur. Her oyun için tek odan olur, yenisi eskisinin yerine geçer.</p>
      </form>
      <section className="space-y-3" aria-labelledby="open-rooms">
        <h2 id="open-rooms" className="text-lg font-bold">Açık odalar</h2>
        {rooms.length === 0 ? <EmptyState icon={Gamepad2} title="Henüz açık oda yok" text="İlk odayı sen aç, arkadaşların katılsın." /> : rooms.map((room) => <GameRoomCard key={room.id} room={room} />)}
      </section>
    </div>
  );
}
