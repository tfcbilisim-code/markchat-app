import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Clock, Gift, ImagePlus, Loader2, MoreVertical, Send, Settings, Share2, Shield, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { BubbleBox } from "@/components/mc/chat-bubble";
import { MessageReactions } from "@/components/mc/message-reactions";
import { GameTile, RoomJoin, roomHasJoin, RoomStats } from "@/components/mc/game-rooms";
import { RoomVoicePanel, useRoomVoice } from "@/components/mc/room-voice";
import { RouteError } from "@/components/mc/route-error";
import { useMe } from "@/components/mc/use-me";
import { MediaImage, useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { UserBadges } from "@/components/mc/user-badges";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteRoomMessage, gameRoomQuery, giftRoom, removeGameRoom, roomGiftsQuery, roomMessagesQuery, roomModeratorsQuery, sendRoomMessage, setRoomModerator,
  updateGameRoom, uploadImage, visitGameRoom, walletQuery, type GameRoomView, type RoomMessage,
} from "@/lib/data";
import { clockTime } from "@/lib/format";
import { gameLaunchUrl, ROOM_BACKGROUNDS, ROOM_COPY, ROOM_MESSAGE_MAX, roomClock, roomGiftProblem, type RoomGame } from "@/lib/game-rooms";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "sohbet", label: "Sohbet" },
  { id: "sesli", label: "Sesli sohbet" },
  { id: "hediyeler", label: "Atılan hediyeler" },
] as const;

export const Route = createFileRoute("/_authenticated/oda/$roomId")({
  validateSearch: z.object({ sekme: z.string().optional() }),
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.roomId)) throw notFound();
    const room = await context.queryClient.ensureQueryData(gameRoomQuery(params.roomId));
    if (!room) throw notFound();
  },
  head: () => pageHead("Oyun odası", "MarkChat'te açık bir oyun odası: sohbet, sesli sohbet ve hediyeler."),
  component: RoomPage,
  errorComponent: RouteError,
  notFoundComponent: RoomClosed,
});

function RoomClosed() {
  return (
    <div className="grid h-dvh place-items-center p-6 text-center">
      <div className="space-y-3">
        <h1 className="text-xl font-bold">Bu oda kapanmış</h1>
        <p className="text-sm text-muted-foreground">Odalar 6 saat açık kalır. Açık odalara göz atabilirsin.</p>
        <Button asChild><Link to="/oyun-odalari">Oyun odaları</Link></Button>
      </div>
    </div>
  );
}

function RoomPage() {
  const { roomId } = Route.useParams();
  const { data: room } = useSuspenseQuery(gameRoomQuery(roomId));
  return room ? <Room room={room} /> : <RoomClosed />;
}

function Room({ room }: { room: GameRoomView }) {
  const me = useMe();
  const router = useRouter();
  const client = useQueryClient();
  const { sekme } = Route.useSearch();
  const tab = TABS.find((t) => t.id === sekme)?.id ?? "sohbet";
  const game = room.game as RoomGame;
  const host = room.profiles;
  const isHost = room.host_id === me.id;
  const moderators = useQuery(roomModeratorsQuery(room.id));
  const modIds = new Set((moderators.data ?? []).map((m) => m.id));
  const canModerate = isHost || modIds.has(me.id);
  const voice = useRoomVoice(room.id, me.id);
  const posterUrl = useMediaUrl(room.poster_path);
  const [joinOpen, setJoinOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);

  // Each player counts once towards the room's popularity.
  useEffect(() => {
    if (isHost || me.is_guest) return;
    void visitGameRoom(room.id, me.id).then(() => client.invalidateQueries({ queryKey: ["game-rooms"] })).catch(() => undefined);
  }, [room.id, me.id, me.is_guest, isHost, client]);

  /** Opens the game (or the room's own link) and shows the join details the host shared. */
  function joinGame() {
    const url = gameLaunchUrl(room);
    if (url) window.open(url, "_blank", "noopener");
    if (!url || roomHasJoin(room)) setJoinOpen(true);
    else toast.info("Oyun açılıyor…");
  }

  async function share() {
    const url = `${window.location.origin}/oda/${room.id}`;
    try {
      if (navigator.share) await navigator.share({ title: room.title, url });
      else { await navigator.clipboard.writeText(url); toast.success("Oda bağlantısı kopyalandı"); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Bağlantı paylaşılamadı");
    }
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-3xl flex-col overflow-hidden bg-background pb-[env(safe-area-inset-bottom)]">
      <header className="relative isolate shrink-0 overflow-hidden text-white" data-testid="room-poster">
        {posterUrl ? <img src={posterUrl} alt="" className="absolute inset-0 -z-20 size-full object-cover" /> : <GameTile game={game} className="absolute inset-0 -z-20 aspect-auto h-full w-full scale-150 object-cover blur-lg" />}
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-black/45" />
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-2 pt-2">
          <Button variant="ghost" size="icon" aria-label="Geri" className="size-11 text-white hover:bg-white/15 hover:text-white [&_svg]:size-6" onClick={() => router.history.back()}><ArrowLeft /></Button>
          {host ? (
            <Link to="/u/$username" params={{ username: host.username }} className="flex min-w-0 items-center gap-2">
              <UserAvatar person={host} className="size-10 shrink-0" />
              <span className="truncate font-bold">{host.username}</span>
              <UserBadges userId={host.id} />
            </Link>
          ) : <span />}
          <span className="flex">
            {isHost ? <Button variant="ghost" size="icon" aria-label="Oda ayarları" className="size-11 text-white hover:bg-white/15 hover:text-white [&_svg]:size-6" onClick={() => setSettingsOpen(true)}><Settings /></Button> : null}
            <Button variant="ghost" size="icon" aria-label="Odayı paylaş" className="size-11 text-white hover:bg-white/15 hover:text-white [&_svg]:size-6" onClick={() => void share()}><Share2 /></Button>
          </span>
        </div>
        <h1 className="line-clamp-2 px-4 pt-3 text-xl font-extrabold leading-tight">{room.title}</h1>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pb-3 pt-6">
          <GameTile game={game} className="w-9" />
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><RoomStats room={room} className="text-sm" /><RoomClock createdAt={room.created_at} /></span>
          {game === "irl" && !roomHasJoin(room) ? <span className="text-xs font-bold">{ROOM_COPY[game].label}</span> : <Button size="sm" className="bg-success font-extrabold uppercase text-white hover:bg-success/90" onClick={joinGame}>Oyuna katıl</Button>}
        </div>
      </header>

      <nav className="flex shrink-0 gap-5 overflow-x-auto border-b border-border px-4" role="tablist" aria-label="Oda bölümleri">
        {TABS.map((t) => (
          <Link key={t.id} to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: t.id }} replace role="tab" aria-selected={t.id === tab}
            className={cn("shrink-0 border-b-2 py-3 text-sm font-extrabold uppercase", t.id === tab ? "border-primary text-foreground" : "border-transparent text-muted-foreground")}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "sohbet" ? (
        <RoomChat room={room} isHost={isHost} canModerate={canModerate} modIds={modIds} onGift={() => setGiftOpen(true)} />
      ) : tab === "sesli" ? (
        <div className="flex-1 overflow-y-auto"><RoomVoicePanel voice={voice} roomId={room.id} meId={me.id} canModerate={canModerate} /></div>
      ) : (
        <RoomGifts room={room} isHost={isHost} onGift={() => setGiftOpen(true)} />
      )}

      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{ROOM_COPY[game].label} oyununa katıl</DialogTitle><DialogDescription>Oda sahibinin paylaştığı bilgiyle oyunda ona katıl.</DialogDescription></DialogHeader>
          <RoomJoin room={room} />
          {roomHasJoin(room) ? null : <p className="text-sm text-muted-foreground">Bu oyun buradan açılamıyor ve oda sahibi katılma bilgisi paylaşmadı. Oyunu kendin açıp sohbetten oda sahibine yaz.</p>}
        </DialogContent>
      </Dialog>
      <GiftDialog room={room} isHost={isHost} open={giftOpen} onOpenChange={setGiftOpen} />
      {isHost ? <RoomSettings room={room} moderators={moderators.data ?? []} open={settingsOpen} onOpenChange={setSettingsOpen} /> : null}
    </div>
  );
}

/** How long the room has been open, ticking every second (00:00,00). */
function RoomClock({ createdAt }: { createdAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (now === null) return null;
  return <span role="timer" aria-label="Odanın açık kalma süresi" data-testid="room-clock" className="flex items-center gap-1 text-sm font-bold tabular-nums"><Clock className="size-4" aria-hidden="true" />{roomClock(createdAt, now)}</span>;
}

function RoomChat({ room, isHost, canModerate, modIds, onGift }: { room: GameRoomView; isHost: boolean; canModerate: boolean; modIds: Set<string>; onGift: () => void }) {
  const me = useMe();
  const client = useQueryClient();
  const messages = useQuery(roomMessagesQuery(room.id));
  const backgroundUrl = useMediaUrl(room.background_path);
  const background = room.background_path ? "bg-background" : ROOM_BACKGROUNDS.find((b) => b.id === room.background)?.className ?? "bg-background";
  const [text, setText] = useState("");
  const photoInput = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const trimmed = text.trim();
  const refresh = () => client.invalidateQueries({ queryKey: ["room-messages", room.id] });
  const send = useMutation({
    mutationFn: (content: string) => sendRoomMessage(room.id, me.id, { content }),
    onSuccess: async () => { setText(""); await refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const sendPhoto = useMutation({
    mutationFn: async (file: File) => sendRoomMessage(room.id, me.id, { imagePath: await uploadImage(me.id, file) }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({ mutationFn: deleteRoomMessage, onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const moderate = useMutation({
    mutationFn: (input: { userId: string; on: boolean }) => setRoomModerator(room.id, input.userId, input.on),
    onSuccess: async (_d, input) => { await client.invalidateQueries({ queryKey: ["room-moderators", room.id] }); toast.success(input.on ? "Moderatör yapıldı" : "Moderatörlük kaldırıldı"); },
    onError: (e) => toast.error(e.message),
  });
  const lastId = messages.data?.at(-1)?.id;
  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [lastId]);

  return (
    <>
      <div className={cn("relative isolate flex-1 overflow-hidden", background)}>
        {backgroundUrl ? <img src={backgroundUrl} alt="" className="pointer-events-none absolute inset-0 -z-10 size-full object-cover opacity-30" /> : null}
        <div className="h-full space-y-3 overflow-y-auto px-3 py-4" aria-live="polite" aria-label="Oda sohbeti">
          {messages.isPending ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Yükleniyor…</p>
          ) : messages.isError ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Sohbet yüklenemedi.</p>
          ) : messages.data.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Henüz mesaj yok. İlk mesajı sen yaz.</p>
          ) : (
            messages.data.map((m) => (
              <ChatLine key={m.id} message={m} hostId={room.host_id} isMod={modIds.has(m.sender_id)}
                canDelete={canModerate || m.sender_id === me.id} canPromote={isHost && m.sender_id !== me.id}
                onDelete={() => remove.mutate(m.id)} onModerate={(on) => moderate.mutate({ userId: m.sender_id, on })} />
            ))
          )}
          <div ref={bottom} />
        </div>
      </div>
      <form className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); if (trimmed && !send.isPending) send.mutate(trimmed); }}>
        <input ref={photoInput} type="file" accept="image/*" className="sr-only" aria-label="Fotoğraf seç" onChange={(e) => { const file = e.target.files?.[0]; if (file) sendPhoto.mutate(file); e.target.value = ""; }} />
        <Button type="button" variant="ghost" size="icon" disabled={sendPhoto.isPending} aria-label="Fotoğraf gönder" className="size-11 rounded-full" onClick={() => photoInput.current?.click()}>
          {sendPhoto.isPending ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        </Button>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={ROOM_MESSAGE_MAX} placeholder="Mesaj yaz…" aria-label="Mesaj yaz"
          className="h-11 w-full rounded-full border border-input bg-secondary px-4 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
        {isHost ? null : <Button type="button" variant="ghost" size="icon" aria-label="Hediye gönder" className="size-11 rounded-full text-primary [&_svg]:size-6" onClick={onGift}><Gift /></Button>}
        <Button type="submit" size="icon" disabled={!trimmed || send.isPending} aria-label="Mesajı gönder" className="size-11 rounded-full bg-primary"><Send /></Button>
      </form>
    </>
  );
}

function ChatLine({ message, hostId, isMod, canDelete, canPromote, onDelete, onModerate }: {
  message: RoomMessage; hostId: string; isMod: boolean; canDelete: boolean; canPromote: boolean; onDelete: () => void; onModerate: (on: boolean) => void;
}) {
  const author = message.author;
  if (!author) return null;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2" data-testid="room-message">
      <Link to="/u/$username" params={{ username: author.username }} aria-label={`${author.username} profili`}><UserAvatar person={author} className="size-9" /></Link>
      <div className="min-w-0">
        <p className="flex min-w-0 items-center gap-1.5 text-xs">
          <span className="truncate font-bold">{author.username}</span>
          <UserBadges userId={author.id} />
          {author.id === hostId ? <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">Oda sahibi</span> : isMod ? <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-bold"><Shield className="size-3" aria-hidden="true" />Moderatör</span> : null}
          <time dateTime={message.created_at} className="shrink-0 text-[10px] text-muted-foreground">{clockTime(message.created_at)}</time>
        </p>
        <div className="mt-1 flex">
          {message.image_path ? (
            <MediaImage path={message.image_path} alt="Gönderilen fotoğraf" className="max-h-72 w-56 max-w-full rounded-xl object-cover" />
          ) : (
            <BubbleBox bubbleId={author.chat_bubble} className="max-w-full rounded-tl-sm"><p className="whitespace-pre-wrap break-words">{message.content}</p></BubbleBox>
          )}
        </div>
        <MessageReactions scope="room" messageId={message.id} rows={message.message_reactions} refreshKey={["room-messages", message.room_id]} />
      </div>
      {canDelete || canPromote ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`${author.username} mesajı için seçenekler`} className="size-8 text-muted-foreground"><MoreVertical /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canPromote ? <DropdownMenuItem onSelect={() => onModerate(!isMod)}><Shield />{isMod ? "Moderatörlüğü kaldır" : "Moderatör yap"}</DropdownMenuItem> : null}
            {canDelete ? <DropdownMenuItem onSelect={onDelete}><Trash2 />Mesajı sil</DropdownMenuItem> : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : <span />}
    </div>
  );
}

function RoomGifts({ room, isHost, onGift }: { room: GameRoomView; isHost: boolean; onGift: () => void }) {
  const gifts = useQuery(roomGiftsQuery(room.id));
  const total = (gifts.data ?? []).reduce((sum, g) => sum + g.amount, 0);
  return (
    <section className="flex-1 space-y-3 overflow-y-auto p-4" aria-label="Atılan hediyeler">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="text-sm text-muted-foreground">Bu odada toplam <span className="font-bold text-foreground">{total.toLocaleString("tr-TR")} jeton</span> hediye edildi. Hediyeler oda sahibine gider ve odanın popülerliğini artırır.</p>
        {isHost ? null : <Button onClick={onGift}><Gift />Hediye gönder</Button>}
      </div>
      {gifts.isPending ? <p className="py-8 text-center text-sm text-muted-foreground">Yükleniyor…</p> : gifts.data?.length ? (
        <ul className="space-y-2">
          {gifts.data.map((g) => (
            <li key={g.id} className="panel grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3" data-testid="room-gift">
              {g.sender ? <UserAvatar person={g.sender} className="size-9" /> : <span className="size-9" />}
              <span className="min-w-0"><span className="block truncate text-sm font-bold">{g.sender?.username ?? "Oyuncu"}</span><time dateTime={g.created_at} className="text-xs text-muted-foreground">{clockTime(g.created_at)}</time></span>
              <span className="text-sm font-extrabold text-primary">+{g.amount.toLocaleString("tr-TR")} jeton</span>
            </li>
          ))}
        </ul>
      ) : <p className="py-8 text-center text-sm text-muted-foreground">Henüz hediye gönderilmedi.</p>}
    </section>
  );
}

function GiftDialog({ room, isHost, open, onOpenChange }: { room: GameRoomView; isHost: boolean; open: boolean; onOpenChange: (open: boolean) => void }) {
  const me = useMe();
  const client = useQueryClient();
  const [text, setText] = useState("50");
  const wallet = useQuery({ ...walletQuery(me.id), enabled: open });
  const balance = Math.max(0, wallet.data?.balance ?? 0);
  const amount = Number(text);
  const problem = wallet.data ? roomGiftProblem(amount, balance, isHost) : null;
  const send = useMutation({
    mutationFn: () => giftRoom(room.id, amount),
    onSuccess: async () => {
      toast.success(`${amount.toLocaleString("tr-TR")} jeton hediye ettin`);
      onOpenChange(false);
      await Promise.all([client.invalidateQueries({ queryKey: ["wallet"] }), client.invalidateQueries({ queryKey: ["room-gifts", room.id] }), client.invalidateQueries({ queryKey: ["game-rooms"] })]);
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Odaya jeton hediye et</DialogTitle>
          <DialogDescription>Bakiyen: {wallet.data ? `${balance.toLocaleString("tr-TR")} jeton` : "yükleniyor…"}. Hediye {room.profiles?.username ?? "oda sahibi"} oyuncusuna gider.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (wallet.data && !problem) send.mutate(); }}>
          <div className="grid grid-cols-4 gap-2">
            {[10, 50, 100, 500].map((n) => <Button key={n} type="button" variant={amount === n ? "default" : "secondary"} onClick={() => setText(String(n))}>{n}</Button>)}
          </div>
          <div className="space-y-2">
            <Label htmlFor="room-gift-amount">Jeton miktarı</Label>
            <Input id="room-gift-amount" type="number" inputMode="numeric" min={1} step={1} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          {problem ? <p className="text-sm text-destructive">{problem}</p> : null}
          <Button type="submit" className="w-full" disabled={!wallet.data || Boolean(problem) || send.isPending}>{send.isPending ? <Loader2 className="animate-spin" /> : <Gift />}Gönder</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RoomSettings({ room, moderators, open, onOpenChange }: { room: GameRoomView; moderators: { id: string; username: string }[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const me = useMe();
  const client = useQueryClient();
  const router = useRouter();
  const posterInput = useRef<HTMLInputElement>(null);
  const backgroundInput = useRef<HTMLInputElement>(null);
  const refresh = () => client.invalidateQueries({ queryKey: ["game-rooms"] });
  const save = useMutation({
    mutationFn: async (input: { poster?: File | null; background?: string; backgroundFile?: File }) => {
      if (input.poster !== undefined) await updateGameRoom(room.id, { poster_path: input.poster ? await uploadImage(me.id, input.poster) : null });
      if (input.backgroundFile) await updateGameRoom(room.id, { background: "plain", background_path: await uploadImage(me.id, input.backgroundFile) });
      else if (input.background) await updateGameRoom(room.id, { background: input.background, background_path: null });
    },
    onSuccess: async () => { await refresh(); toast.success("Oda güncellendi"); },
    onError: (e) => toast.error(e.message),
  });
  const demote = useMutation({
    mutationFn: (userId: string) => setRoomModerator(room.id, userId, false),
    onSuccess: () => client.invalidateQueries({ queryKey: ["room-moderators", room.id] }),
    onError: (e) => toast.error(e.message),
  });
  const close = useMutation({
    mutationFn: () => removeGameRoom(room.id),
    onSuccess: async () => { await refresh(); toast.success("Oda kapatıldı"); await router.navigate({ to: "/oyun-odalari" }); },
    onError: (e) => toast.error(e.message),
  });
  const busy = save.isPending;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Oda ayarları</DialogTitle><DialogDescription>Afişi, sohbet arka planını ve moderatörleri buradan yönet.</DialogDescription></DialogHeader>
        <section className="space-y-2">
          <h3 className="text-sm font-bold">Oda afişi</h3>
          <input ref={posterInput} type="file" accept="image/*" className="sr-only" aria-label="Afiş görseli seç" onChange={(e) => { const file = e.target.files?.[0]; if (file) save.mutate({ poster: file }); e.target.value = ""; }} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => posterInput.current?.click()}><ImagePlus />Afişi değiştir</Button>
            {room.poster_path ? <Button variant="ghost" size="sm" disabled={busy} onClick={() => save.mutate({ poster: null })}>Afişi kaldır</Button> : null}
          </div>
        </section>
        <section className="space-y-2">
          <h3 className="text-sm font-bold">Sohbet arka planı</h3>
          <input ref={backgroundInput} type="file" accept="image/*" className="sr-only" aria-label="Arka plan fotoğrafı seç" onChange={(e) => { const file = e.target.files?.[0]; if (file) save.mutate({ backgroundFile: file }); e.target.value = ""; }} />
          <div className="flex flex-wrap gap-2">
            {ROOM_BACKGROUNDS.map((b) => {
              const active = room.background === b.id && !room.background_path;
              return <Button key={b.id} variant={active ? "default" : "secondary"} size="sm" aria-pressed={active} disabled={busy} onClick={() => save.mutate({ background: b.id })}>{b.label}</Button>;
            })}
            <Button variant={room.background_path ? "default" : "secondary"} size="sm" disabled={busy} onClick={() => backgroundInput.current?.click()}><ImagePlus />Fotoğraf</Button>
          </div>
        </section>
        <section className="space-y-2">
          <h3 className="text-sm font-bold">Moderatörler</h3>
          {moderators.length ? (
            <ul className="space-y-1">
              {moderators.map((m) => (
                <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                  <span className="truncate font-semibold">{m.username}</span>
                  <Button variant="ghost" size="sm" disabled={demote.isPending} onClick={() => demote.mutate(m.id)}>Kaldır</Button>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">Henüz moderatör yok. Sohbette bir oyuncunun mesajındaki üç noktadan “Moderatör yap”ı seç.</p>}
        </section>
        <Button variant="destructive" disabled={close.isPending} onClick={() => close.mutate()}><Trash2 />Odayı kapat</Button>
      </DialogContent>
    </Dialog>
  );
}
