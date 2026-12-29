import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Compass, Plus, Users } from "lucide-react";
import { useState, type ReactNode } from "react";

import { LoadError } from "@/components/mc/empty-state";
import { NewGroupDialog } from "@/components/mc/group";
import { ChatListSkeleton } from "@/components/mc/skeletons";
import { useMe } from "@/components/mc/use-me";
import { MediaImage, UserAvatar } from "@/components/mc/user-avatar";
import { conversationsQuery, myRoomsQuery } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { isGuestMode } from "@/lib/guest-access";
import { cn } from "@/lib/utils";

const KINDS = [
  { id: "arkadaslar", label: "Mesajlar" },
  { id: "gruplar", label: "Gruplar" },
  { id: "topluluklar", label: "Topluluklar" },
] as const;
type Kind = (typeof KINDS)[number]["id"];

export const Route = createFileRoute("/_authenticated/mesajlar/")({
  validateSearch: (search: Record<string, unknown>): { tur?: string } =>
    typeof search["tur"] === "string" ? { tur: search["tur"] } : {},
  head: () => pageHead("Sohbetler", "Arkadaş, grup ve topluluk sohbetlerin."),
  component: InboxPage,
});

const ROW = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-1 py-3.5 hover:bg-accent/50";
const ACTION = "flex h-14 items-center justify-center rounded-lg bg-card font-bold text-foreground shadow-tile hover:bg-accent";

/** The quiet "nothing here" block of the chat screen: four small shapes, a title and one line. */
function NoChats({ title, text }: { title: string; text: string }) {
  return (
    <div className="px-6 pt-14 text-center" data-testid="no-chats">
      <div className="flex items-center justify-center gap-3 text-muted-foreground/50" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="size-4 fill-current"><path d="M8 1.5 15.5 14.5h-15z" /></svg>
        <span className="size-3.5 rounded-[3px] bg-current" />
        <span className="size-4 rounded-full bg-current" />
        <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="3.2" strokeLinecap="round"><path d="M3 3l10 10M13 3 3 13" /></svg>
      </div>
      <h2 className="mt-8 text-xl font-semibold text-muted-foreground">{title}</h2>
      <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground/80">{text}</p>
    </div>
  );
}

function InboxPage() {
  const me = useMe();
  const guest = isGuestMode();
  const { tur } = Route.useSearch();
  const kind: Kind = KINDS.find((k) => k.id === tur)?.id ?? "arkadaslar";
  const conversations = useQuery({ ...conversationsQuery(me.id), enabled: !guest });
  const rooms = useQuery({ ...myRoomsQuery(me.id), enabled: !guest });
  const [newGroup, setNewGroup] = useState(false);
  const roomKind = kind === "gruplar" ? "group" : "community";
  const visibleRooms = (rooms.data ?? []).filter((r) => r.kind === roomKind);
  const canGroup = !me.is_guest;

  let primary: ReactNode;
  if (kind === "gruplar") {
    primary = canGroup ? (
      <button type="button" onClick={() => setNewGroup(true)} className={cn(ACTION, "gap-2 px-4")}><Plus className="size-5" aria-hidden="true" /><span className="truncate">Yeni Grup Oluştur</span></button>
    ) : <span />;
  } else if (kind === "topluluklar") {
    primary = <Link to="/topluluk" className={cn(ACTION, "gap-2 px-4")}><Plus className="size-5" aria-hidden="true" /><span className="truncate">Topluluk Bul</span></Link>;
  } else {
    primary = <Link to="/kesfet" search={{ q: "" }} className={cn(ACTION, "gap-2 px-4")}><Plus className="size-5" aria-hidden="true" /><span className="truncate">Yeni Sohbet Oluştur</span></Link>;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="sr-only">Sohbetler</h1>
      <nav aria-label="Sohbet türü" className="-mx-4 grid grid-cols-3 border-b border-border sm:mx-0">
        {KINDS.map((k) => (
          <Link
            key={k.id}
            to="/mesajlar"
            search={{ tur: k.id }}
            replace
            aria-current={kind === k.id ? "page" : undefined}
            className={cn("-mb-px truncate border-b-[3px] px-1 py-4 text-center text-[15px] font-bold uppercase tracking-wide", kind === k.id ? "border-primary text-primary" : "border-transparent text-muted-foreground")}
          >
            {k.label}
          </Link>
        ))}
      </nav>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2.5">
        {primary}
        <Link to="/kesfet" search={{ q: "" }} aria-label="Oyuncu bul" className={cn(ACTION, "w-14")}><Compass className="size-6" aria-hidden="true" /></Link>
        {canGroup ? (
          <button type="button" onClick={() => setNewGroup(true)} aria-label="Yeni grup" className={cn(ACTION, "w-14")}><Users className="size-6" aria-hidden="true" /></button>
        ) : null}
      </div>
      <NewGroupDialog open={newGroup} onOpenChange={setNewGroup} />

      guest || conversations.isPending || conversations.isError ? (
          <ChatListSkeleton />
        ) : conversations.isError ? (
          <LoadError onRetry={() => void conversations.refetch()} />
        ) : conversations.data.length === 0 ? (
          <NoChats title="Yeni mesaj yok" text="Arkadaşlarınla yazışmaların burada görünür. Yeni bir sohbet başlatabilirsin." />
        ) : (
          <ul>
            {conversations.data.map(({ other, last, unread }) => (
              <li key={other.id}>
                <Link to="/mesajlar/$userId" params={{ userId: other.id }} className={ROW}>
                  <UserAvatar person={other} className="size-12" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{other.username}</span>
                    <span className={cn("block truncate text-sm", unread > 0 ? "font-semibold text-foreground" : "text-muted-foreground")}>
                      {last.sender_id === me.id ? "Sen: " : ""}
                      {last.content}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1.5">
                    <time dateTime={last.created_at} className="text-xs text-muted-foreground">{timeAgo(last.created_at)}</time>
                    {unread > 0 ? (
                      <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] font-bold leading-5 text-primary-foreground">{unread}</span>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : guest || rooms.isPending || rooms.isError ? (
        <ChatListSkeleton />
      ) : visibleRooms.length === 0 ? (
        <NoChats
          title={kind === "gruplar" ? "Henüz grup yok" : "Henüz topluluk sohbeti yok"}
          text={kind === "gruplar" ? "Gruplar gizlidir. Kendi grubunu kur ya da bir arkadaşının seni eklemesini bekle." : "Bir topluluğa katıl ya da kendi topluluğunu kur; sohbeti burada görünür."}
        />
      ) : (
        <ul>
          {visibleRooms.map((room) => (
            <li key={room.id}>
          <Link
                to="/topluluklar/$communityId"
                params={{ communityId: room.id }}
                search={room.kind === "community" ? { sekme: "sohbet", yonet: "" } : { sekme: "", yonet: "" }}
                className={ROW}
          > 
                {room.logo_path ? (
                  <MediaImage path={room.logo_path} alt="" className={cn("size-12 shrink-0 object-cover", room.kind === "group" ? "rounded-full" : "rounded-2xl")} />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary"><Users className="size-6" aria-hidden="true" /></span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{room.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {room.last ? `${room.last.sender_id === me.id ? "Sen: " : ""}${room.last.content}` : "Henüz mesaj yok"}
                  </span>
                </span>
                {room.last ? <time dateTime={room.last.created_at} className="text-xs text-muted-foreground">{timeAgo(room.last.created_at)}</time> : <span />}
              </Link>
            </li>
          ))}
        </ul>
      )}
      </div>
    </div>
  );
}
