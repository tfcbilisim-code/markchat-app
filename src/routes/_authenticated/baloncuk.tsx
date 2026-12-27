import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, DoorOpen, Gamepad2, MessageSquare, Phone, Send, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { BubbleBox } from "@/components/mc/chat-bubble";
import { GameTile } from "@/components/mc/game-rooms";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar, useMediaUrl } from "@/components/mc/user-avatar";
import {
  channelsQuery,
  communityMessagesQuery,
  conversationsQuery,
  dynamicGamesQuery,
  gameChatQuery,
  gameRoomsQuery,
  myRoomsQuery,
  notificationsQuery,
  playersQuery,
  sendCommunityMessage,
  sendGameChat,
  sendMessage,
  threadQuery,
} from "@/lib/data";
import { clockTime } from "@/lib/format";
import { isBuiltInGame, isValidGameSlug, roomGameTag } from "@/lib/game-rooms";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  sekme: z.enum(["arkadaslar", "sohbet", "oyun", "odalar", "bildirimler"]).catch("arkadaslar").optional(),
  oyun: z.string().optional(),
  ad: z.string().optional(),
  paket: z.string().optional(),
  kisi: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/baloncuk")({
  validateSearch: searchSchema,
  head: () => pageHead("Baloncuk", "MarkChat oyun içi paneli."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: BubblePage,
});

function DynamicIcon({ iconPath, className }: { iconPath: string | null; className?: string }) {
  const url = useMediaUrl(iconPath);
  if (url) {
    return (
      <span className={cn("relative block aspect-square shrink-0 overflow-hidden rounded-[10%] bg-secondary", className)}>
        <img src={url} alt="" className="size-full scale-[1.18] object-cover" />
      </span>
    );
  }
  return (
    <span className={cn("grid aspect-square shrink-0 place-items-center rounded-[10%] bg-secondary text-foreground", className)}>
      <Gamepad2 className="size-1/2" />
    </span>
  );
}

function BubblePage() {
  const { sekme = "arkadaslar", oyun, kisi } = Route.useSearch();
  const navigate = useNavigate();

  const openChatWith = (userId: string) => {
    void navigate({ to: "/baloncuk", search: { sekme: "sohbet", kisi: userId }, replace: true });
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-transparent p-2.5 text-foreground">
      {sekme === "arkadaslar" ? <FriendsView onChat={openChatWith} /> : null}
      {sekme === "sohbet" ? <ChatView initialUserId={kisi} /> : null}
      {sekme === "oyun" ? <GameChatView gameSlug={oyun} /> : null}
      {sekme === "odalar" ? <RoomsView /> : null}
      {sekme === "bildirimler" ? <AlertsView /> : null}
    </div>
  );
}

/* ---------- Arkadaşlar (referanstaki 2 sütunlu kart düzeni) ---------- */
function FriendsView({ onChat }: { onChat: (userId: string) => void }) {
  const me = useMe();
  const players = useQuery(playersQuery(me.id, ""));
  const list = players.data ?? [];

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
      <header className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <span>Arkadaşlar</span>
          <span className="inline-block size-2 rounded-full bg-emerald-400" aria-hidden="true" />
          <span className="text-muted-foreground">{list.length}</span>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {players.isPending ? (
          <p className="py-8 text-center text-xs text-muted-foreground">Yükleniyor...</p>
        ) : list.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">Henüz başka oyuncu yok.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {list.map((person) => (
              <li
                key={person.id}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-secondary/75 px-3 py-2.5"
              >
                <UserAvatar person={person} className="size-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold leading-tight" translate="no">
                    {person.username}
                  </p>
                  <p className="truncate text-xs text-muted-foreground" translate="no">
                    @{person.username}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <Link
                    to="/mesajlar/$userId"
                    params={{ userId: person.id }}
                    search={{ ara: "1" }}
                    aria-label={`${person.username} ara`}
                    className="grid size-7 place-items-center rounded-lg bg-card/70 text-foreground transition hover:bg-primary hover:text-primary-foreground"
                  >
                    <Phone className="size-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onChat(person.id)}
                    aria-label={`${person.username} ile sohbet`}
                    className="grid size-7 place-items-center rounded-lg bg-card/70 text-foreground transition hover:bg-primary hover:text-primary-foreground"
                  >
                    <MessageSquare className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ---------- Sohbet (Kişiler · Gruplar · Topluluklar) ---------- */
function ChatView({ initialUserId }: { initialUserId?: string }) {
  const me = useMe();
  const client = useQueryClient();
  const [groupTab, setGroupTab] = useState<"kisiler" | "gruplar" | "topluluklar">("kisiler");
  const [selectedUser, setSelectedUser] = useState<string | null>(initialUserId ?? null);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (initialUserId) {
      setGroupTab("kisiler");
      setSelectedUser(initialUserId);
      setSelectedRoom(null);
    }
  }, [initialUserId]);

  const convs = useQuery(conversationsQuery(me.id));
  const rooms = useQuery(myRoomsQuery(me.id));
  const filteredRooms = (rooms.data ?? []).filter((r) =>
    groupTab === "gruplar" ? r.kind === "group" : r.kind !== "group",
  );

  const thread = useQuery({ ...threadQuery(me.id, selectedUser ?? ""), enabled: groupTab === "kisiler" && !!selectedUser });
  const channels = useQuery({ ...channelsQuery(selectedRoom ?? ""), enabled: groupTab !== "kisiler" && !!selectedRoom });
  const firstChannelId = channels.data?.[0]?.id ?? null;
  const roomMessages = useQuery({ ...communityMessagesQuery(selectedRoom ?? ""), enabled: groupTab !== "kisiler" && !!selectedRoom });

  const sendMut = useMutation({
    mutationFn: async () => {
      const text = draft.trim();
      if (!text) return;
      if (groupTab === "kisiler" && selectedUser) {
        await sendMessage(me.id, selectedUser, text);
        await client.invalidateQueries({ queryKey: ["thread", me.id, selectedUser] });
        await client.invalidateQueries({ queryKey: ["conversations", me.id] });
      } else if (groupTab !== "kisiler" && selectedRoom && firstChannelId) {
        await sendCommunityMessage(selectedRoom, firstChannelId, me.id, text);
        await client.invalidateQueries({ queryKey: ["community-messages", selectedRoom] });
      }
      setDraft("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Mesaj gönderilemedi"),
  });

  const activeListOpen = groupTab === "kisiler" ? !!selectedUser : !!selectedRoom;

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      <div className="flex items-center gap-1.5">
        {(
          [
            ["kisiler", "Kişiler"],
            ["gruplar", "Gruplar"],
            ["topluluklar", "Topluluklar"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setGroupTab(id);
              setSelectedUser(null);
              setSelectedRoom(null);
            }}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-bold transition",
              groupTab === id ? "bg-primary text-primary-foreground" : "bg-secondary/75 text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-hidden sm:grid-cols-[200px_1fr]">
        {/* Liste */}
        <div className={cn("min-h-0 overflow-y-auto rounded-xl border border-border/60 bg-secondary/55 p-1.5", activeListOpen && "hidden sm:block")}>
          {groupTab === "kisiler" ? (
            (convs.data ?? []).length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">Henüz mesaj yok.</p>
            ) : (
              <ul className="space-y-1">
                {(convs.data ?? []).map((c) => (
                  <li key={c.other.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedUser(c.other.id)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition",
                        selectedUser === c.other.id ? "bg-primary/25 text-foreground" : "hover:bg-card/50",
                      )}
                    >
                      <UserAvatar person={c.other} className="size-8 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold" translate="no">{c.other.username}</span>
                        <span className="block truncate text-[11px] text-muted-foreground" translate="no">{c.last.content}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : filteredRooms.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              {groupTab === "gruplar" ? "Grup yok." : "Topluluk yok."}
            </p>
          ) : (
            <ul className="space-y-1">
              {filteredRooms.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(r.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition",
                      selectedRoom === r.id ? "bg-primary/25 text-foreground" : "hover:bg-card/50",
                    )}
                  >
                    <Users className="size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 truncate text-xs font-bold" translate="no">{r.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Mesajlar */}
        <div className={cn("flex min-h-0 flex-col overflow-hidden rounded-xl border border-border/60 bg-secondary/55", !activeListOpen && "hidden sm:flex")}>
          {!activeListOpen ? (
            <div className="grid flex-1 place-items-center p-4 text-center text-xs text-muted-foreground">
              Soldan bir sohbet seç.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-border/50 px-3 py-1.5">
                <button
                  type="button"
                  onClick={() => { setSelectedUser(null); setSelectedRoom(null); }}
                  className="text-xs font-bold text-primary sm:hidden"
                >
                  ← Liste
                </button>
                <span className="truncate text-xs font-bold text-muted-foreground">
                  {groupTab === "kisiler" ? "Özel Sohbet" : groupTab === "gruplar" ? "Grup Sohbeti" : "Topluluk Sohbeti"}
                </span>
              </div>

              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2.5">
                {groupTab === "kisiler"
                  ? (thread.data ?? []).map((m) => {
                      const mine = m.sender_id === me.id;
                      return (
                        <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                          <BubbleBox
                                                      <BubbleBox
                            bubbleId={null}
                            className={cn(

                            className={cn(
                              "max-w-[82%] rounded-xl px-2.5 py-1.5 text-xs",
                              mine ? "bg-primary text-primary-foreground" : "bg-card text-foreground",
                            )}
                          >
                            <span translate="no">{m.content}</span>
                            <span className="ml-2 text-[10px] opacity-70">{clockTime(m.created_at)}</span>
                          </BubbleBox>
                        </div>
                      );
                    })
                  : (roomMessages.data ?? [])
                      .filter((m) => !firstChannelId || m.channel_id === firstChannelId)
                      .map((m) => {
                        const mine = m.sender_id === me.id;
                        return (
                          <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                            <BubbleBox
                              bubbleId={m.author?.chat_bubble ?? null}
                              className={cn(
                                "max-w-[82%] rounded-xl px-2.5 py-1.5 text-xs",
                                mine ? "bg-primary text-primary-foreground" : "bg-card text-foreground",
                              )}
                            >
                              {!mine && m.author ? (
                                <span className="mr-1.5 font-bold text-primary" translate="no">{m.author.username}:</span>
                              ) : null}
                              <span translate="no">{m.content}</span>
                            </BubbleBox>
                          </div>
                        );
                      })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!me.is_guest) sendMut.mutate();
                }}
                className="flex items-center gap-1.5 border-t border-border/50 p-2"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={me.is_guest ? "Mesaj için giriş yap" : "Mesaj yaz..."}
                  disabled={me.is_guest}
                  className="h-9 min-w-0 flex-1 rounded-full bg-card/85 px-3 text-xs text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  disabled={me.is_guest || !draft.trim() || sendMut.isPending}
                  aria-label="Gönder"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
                >
                  <Send className="size-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Oyun Sohbeti (yalnız logo, isim ve sohbet) ---------- */
function GameChatView({ gameSlug }: { gameSlug?: string }) {
  const me = useMe();
  const client = useQueryClient();
  const [draft, setDraft] = useState("");
  const dynamicGames = useQuery(dynamicGamesQuery);
  const builtIn = gameSlug && isBuiltInGame(gameSlug) ? gameSlug : null;
  const dynamic = !builtIn && gameSlug && isValidGameSlug(gameSlug)
    ? (dynamicGames.data ?? []).find((g) => g.slug === gameSlug) ?? null
    : null;
  const activeGame = builtIn ?? dynamic?.slug ?? "minecraft";
  const label = builtIn ? roomGameTag(builtIn) : dynamic?.label ?? "Oyun Sohbeti";

  const chat = useQuery(gameChatQuery(activeGame));
  const sendMut = useMutation({
    mutationFn: async () => {
      const text = draft.trim();
      if (!text) return;
      await sendGameChat(activeGame, me.id, text);
      setDraft("");
      await client.invalidateQueries({ queryKey: ["game-chat", activeGame] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Mesaj gönderilemedi"),
  });

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      <header className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-secondary/75 px-3 py-2">
        {builtIn ? (
          <GameTile game={builtIn} className="size-8 rounded-[10%]" />
        ) : (
          <DynamicIcon iconPath={dynamic?.icon_path ?? null} className="size-8" />
        )}
        <h1 className="truncate text-sm font-extrabold">{label}</h1>
      </header>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto rounded-xl border border-border/60 bg-secondary/55 p-2.5">
        {(chat.data ?? []).length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">İlk mesajı sen yaz.</p>
        ) : (
          (chat.data ?? []).map((m) => (
            <div key={m.id} className="flex items-start gap-2">
              <BubbleBox
                bubbleId={m.author?.chat_bubble ?? null}
                className="max-w-full rounded-xl bg-card/85 px-2.5 py-1.5 text-xs text-foreground"
              >
                <span className="mr-1.5 font-bold text-primary" translate="no">
                  {m.author?.username ?? "oyuncu"}:
                </span>
                <span translate="no">{m.content}</span>
              </BubbleBox>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!me.is_guest) sendMut.mutate();
        }}
        className="flex items-center gap-1.5"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={me.is_guest ? "Mesaj için giriş yap" : `${label} sohbetine yaz...`}
          disabled={me.is_guest}
          className="h-9 min-w-0 flex-1 rounded-full bg-card/85 px-3 text-xs text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={me.is_guest || !draft.trim() || sendMut.isPending}
          aria-label="Gönder"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
        >
          <Send className="size-4" />
        </button>
      </form>
    </section>
  );
}

/* ---------- Canlı Odalar ---------- */
function RoomsView() {
  const rooms = useQuery(gameRoomsQuery);
  const list = rooms.data ?? [];

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      <header className="flex items-center gap-2 px-1 text-sm font-extrabold">
        <DoorOpen className="size-4 text-primary" />
        <span>Canlı Odalar</span>
        <span className="text-muted-foreground">{list.length}</span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {list.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">Şu an açık oda yok.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {list.map((room) => (
              <li key={room.id}>
                <Link
                  to="/oda/$roomId"
                  params={{ roomId: room.id }}
                  search={{ sekme: "sohbet" }}
                  className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-secondary/75 px-3 py-2.5 transition hover:border-primary"
                >
                  {isBuiltInGame(room.game) ? (
                    <GameTile game={room.game} className="size-9 rounded-[10%]" />
                  ) : (
                    <DynamicIcon iconPath={null} className="size-9" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-extrabold" translate="no">{room.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {room.visitors} kişi · @{room.profiles?.username ?? "oyuncu"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ---------- Bildirimler ---------- */
function AlertsView() {
  const me = useMe();
  const alerts = useQuery(notificationsQuery(me.id));
  const list = alerts.data ?? [];

  const textFor = (kind: string) => {
    if (kind === "follow") return "seni takip etti";
    if (kind === "like") return "gönderini beğendi";
    if (kind === "comment") return "gönderine yorum yaptı";
    if (kind === "gift") return "jeton gönderdi";
    if (kind === "sale") return "ürününü satın aldı";
    return "yeni gönderi paylaştı";
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      <header className="flex items-center gap-2 px-1 text-sm font-extrabold">
        <Bell className="size-4 text-primary" />
        <span>Bildirimler</span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {list.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">Yeni bildirim yok.</p>
        ) : (
          <ul className="space-y-1.5">
            {list.slice(0, 30).map((n) => (
              <li
                key={n.id}
                className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-secondary/75 px-3 py-2"
              >
                <UserAvatar person={n.person} className="size-8 shrink-0" />
                <p className="min-w-0 flex-1 truncate text-xs">
                  <span className="font-bold" translate="no">{n.person.username}</span>{" "}
                  <span className="text-muted-foreground">{textFor(n.kind)}</span>
                </p>
                <span className="shrink-0 text-[10px] text-muted-foreground">{clockTime(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
