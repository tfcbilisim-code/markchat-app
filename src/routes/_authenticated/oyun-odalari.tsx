import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Gamepad2, ImagePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState } from "@/components/mc/empty-state";
import { GameRoomCard, GameTile } from "@/components/mc/game-rooms";
import { CropPick } from "@/components/mc/image-cropper";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { useMediaUrl } from "@/components/mc/user-avatar";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dynamicGamesQuery, gameRoomsQuery, shareGameRoom, uploadImage } from "@/lib/data";
import { isBuiltInGame, isInfoGame, isValidGameSlug, ROOM_COPY, ROOM_GAMES, roomShareSchema } from "@/lib/game-rooms";
import { Label } from "@/components/ui/label";
import { CROP_POSTER } from "@/lib/crop";
import { cn } from "@/lib/utils";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/oyun-odalari")({
  validateSearch: z.object({ oyun: z.string().optional() }),
  head: () => pageHead("Oyun Odaları", "İstediğin oyunu seç, odanı paylaş, arkadaşların MarkChat’ten oyununa katılsın."),
  loader: ({ context }) => context.queryClient.ensureQueryData(gameRoomsQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: GameRoomsPage,
});
function DynamicRoomTile({ iconPath, className }: { iconPath: string | null; className?: string }) {
  const url = useMediaUrl(iconPath);
  if (url) return <img src={url} alt="" aria-hidden="true" className={cn("aspect-square rounded-[10%] object-cover", className)} />;
  const me = useMe(function DynamicRoomTile({ iconPath, className }: { iconPath: string | null; className?: string }) {
  const url = useMediaUrl(iconPath);
  if (url) return <img src={url} alt="" aria-hidden="true" className={cn("aspect-square rounded-[10%] object-cover", className)} />;
  return <span aria-hidden="true" className={cn("grid aspect-square place-items-center rounded-[10%] bg-secondary text-foreground", className)}><Gamepad2 className="size-1/2" /></span>;
}

function GameRoomsPage() {
);
  const client = useQueryClient();
  const navigate = useNavigate();
  const { oyun } = Route.useSearch();
  const dynamicGames = useQuery(dynamicGamesQuery);
  const dynamicList = dynamicGames.data ?? [];
  const builtIn = oyun && isBuiltInGame(oyun) ? oyun : null;
  const dynamic = !builtIn && oyun && isValidGameSlug(oyun) ? dynamicList.find((g) => g.slug === oyun) ?? null : null;
  const game = builtIn ?? dynamic?.slug ?? "minecraft";
  const copy = builtIn
    ? ROOM_COPY[builtIn]
    : {
        label: dynamic?.label ?? game,
        field: "Oda kodu, davet bağlantısı ya da oyun içi ad",
        placeholder: "İsteğe bağlı oda bilgisi",
        help: "İstersen oda kodunu, davet bağlantını ya da oyun içi adını yaz; boş bırakırsan oda yalnızca sohbet ve sesli sohbet için açılır.",
      };
  const { data: rooms } = useSuspenseQuery(gameRoomsQuery);
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("");
  const [gamertag, setGamertag] = useState("");
  /** The poster is chosen (or skipped) before the room opens. */
  const [poster, setPoster] = useState<File | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!poster) { setPosterUrl(null); return; }
    const url = URL.createObjectURL(poster);
    setPosterUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [poster]);
  const share = useMutation({
    mutationFn: async () => {
      const parsed = roomShareSchema.safeParse({ game, title, value, gamertag });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Bilgileri kontrol et.");
      return shareGameRoom(me.id, { game, title, value, gamertag, posterPath: poster ? await uploadImage(me.id, poster) : null });
    },
    onSuccess: async (roomId) => { await client.invalidateQueries({ queryKey: ["game-rooms"] }); setTitle(""); setValue(""); setGamertag(""); setPoster(null); toast.success("Odan açıldı."); await navigate({ to: "/oda/$roomId", params: { roomId }, search: { sekme: "sohbet" } }); },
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
                {dynamicList.map((g) => (
          <Link key={g.slug} to="/oyun-odalari" search={{ oyun: g.slug }} replace role="tab" aria-selected={g.slug === game} aria-label={g.label} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 p-1.5 text-[11px] font-bold leading-tight", g.slug === game ? "border-primary bg-card text-primary" : "border-transparent text-muted-foreground")}>
            <DynamicRoomTile iconPath={g.icon_path} className="w-full" />
            <span className="line-clamp-2 w-full text-center">{g.label}</span>
          </Link>
        ))}
      </div>
      <form className="panel space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); share.mutate(); }}>
        <h2 className="font-bold">{copy.label} odası aç</h2>
        <p className="text-sm text-muted-foreground">{copy.help}</p>
        <div className="space-y-2"><Label htmlFor="room-title">Oda başlığı</Label><Input id="room-title" value={title} maxLength={80} required disabled={share.isPending} onChange={(e) => setTitle(e.target.value)} placeholder="Gelecek gelsin!" /></div>
        {game === "minecraft" ? <div className="space-y-2"><Label htmlFor="room-gamertag">Microsoft (Xbox) oyuncu etiketin</Label><Input id="room-gamertag" value={gamertag} maxLength={24} disabled={share.isPending} onChange={(e) => setGamertag(e.target.value)} placeholder="OyuncuAdin" autoCapitalize="none" autoCorrect="off" /></div> : null}
        <div className="space-y-2"><Label htmlFor="room-value">{game === "minecraft" ? "Sunucu adresi (isteğe bağlı)" : isInfoGame(game) ? `${copy.field} (isteğe bağlı)` : copy.field}</Label><Input id="room-value" value={value} required={game === "among_us" || game === "roblox"} disabled={share.isPending} onChange={(e) => setValue(e.target.value)} placeholder={copy.placeholder} autoCapitalize="none" autoCorrect="off" /></div>
        <div className="space-y-2" data-testid="room-poster-pick">
          <p className="text-sm font-medium">Oda afişi</p>
          {posterUrl ? (
            <div className="relative overflow-hidden rounded-lg border border-border">
              <img src={posterUrl} alt="Seçilen oda afişi" className="aspect-video w-full object-cover" />
              <button type="button" aria-label="Afişi kaldır" disabled={share.isPending} onClick={() => setPoster(null)} className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5"><X className="size-4" /></button>
            </div>
          ) : null}
          <CropPick aspect={CROP_POSTER} title="Oda afişini kırp" label="Oda afişi seç" maxWidth={1280} disabled={share.isPending}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-secondary px-3 text-sm font-semibold" onCropped={(file) => setPoster(file)}>
            <ImagePlus className="size-4 text-primary" aria-hidden="true" />{poster ? "Afişi değiştir" : "Afiş seç"}
          </CropPick>
          <p className="text-xs text-muted-foreground">Afiş, odanın ana ekrandaki ve içindeki görselidir. Seçmezsen oyunun logosu görünür; odayı açtıktan sonra da değiştirebilirsin.</p>
        </div>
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
