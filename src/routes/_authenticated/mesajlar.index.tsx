import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, Plus, Users } from "lucide-react";
import { useState } from "react";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { NewGroupDialog } from "@/components/mc/group";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { MediaImage, UserAvatar } from "@/components/mc/user-avatar";
import { conversationsQuery, myRoomsQuery } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

const KINDS = [
  { id: "arkadaslar", label: "Arkadaşlar" },
  { id: "gruplar", label: "Gruplar" },
  { id: "topluluklar", label: "Topluluk sohbetleri" },
] as const;
type Kind = (typeof KINDS)[number]["id"];

export const Route = createFileRoute("/_authenticated/mesajlar/")({
  validateSearch: (search: Record<string, unknown>): { tur?: string } =>
    typeof search["tur"] === "string" ? { tur: search["tur"] } : {},
  head: () => pageHead("Sohbetler", "Arkadaş, grup ve topluluk sohbetlerin."),
  component: InboxPage,
});

const ROW = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 hover:bg-accent/50";

function InboxPage() {
  const me = useMe();
  const { tur } = Route.useSearch();
  const kind: Kind = KINDS.find((k) => k.id === tur)?.id ?? "arkadaslar";
  const conversations = useQuery(conversationsQuery(me.id));
  const rooms = useQuery(myRoomsQuery(me.id));
  const [newGroup, setNewGroup] = useState(false);
  const roomKind = kind === "gruplar" ? "group" : "community";
  const visibleRooms = (rooms.data ?? []).filter((r) => r.kind === roomKind);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">Sohbetler</h1>
      <nav aria-label="Sohbet türü" className="grid grid-cols-3 border-b border-border">
        {KINDS.map((k) => (
          <Link
            key={k.id}
            to="/mesajlar"
            search={{ tur: k.id }}
            replace
            aria-current={kind === k.id ? "page" : undefined}
            className={cn("border-b-2 px-1 py-3 text-center text-sm font-bold", kind === k.id ? "border-primary text-primary" : "border-transparent text-muted-foreground")}
          >
            {k.label}
          </Link>
        ))}
      </nav>

      {kind === "gruplar" && !me.is_guest ? (
        <div className="flex justify-end"><Button size="sm" onClick={() => setNewGroup(true)}><Plus />Yeni grup</Button></div>
      ) : null}
      <NewGroupDialog open={newGroup} onOpenChange={setNewGroup} />

      {kind === "arkadaslar" ? (
        conversations.isPending ? (
          <ListSkeleton rows={2} />
        ) : conversations.isError ? (
          <LoadError onRetry={() => void conversations.refetch()} />
        ) : conversations.data.length === 0 ? (
          <EmptyState icon={MessageCircle} title="Henüz sohbetin yok" text="Bir oyuncunun profiline gidip mesaj atarak ilk sohbetini başlat.">
            <Link to="/kesfet" search={{ q: "" }} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Oyuncu bul</Link>
          </EmptyState>
        ) : (
          <ul className="panel divide-y divide-border overflow-hidden">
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
      ) : rooms.isPending ? (
        <ListSkeleton rows={2} />
      ) : rooms.isError ? (
        <LoadError onRetry={() => void rooms.refetch()} />
      ) : visibleRooms.length === 0 ? (
        <EmptyState
          icon={Users}
          title={kind === "gruplar" ? "Henüz bir grupta değilsin" : "Henüz bir toplulukta değilsin"}
          text={kind === "gruplar" ? "Gruplar gizlidir. Kendi grubunu kur ya da bir arkadaşının seni eklemesini bekle." : "Bir topluluğa katıl ya da kendi topluluğunu kur; sohbeti burada görünür."}
        >
          {kind === "gruplar"
            ? (me.is_guest ? null : <Button onClick={() => setNewGroup(true)}><Plus />Yeni grup</Button>)
            : <Link to="/topluluk" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Topluluk bul</Link>}
        </EmptyState>
      ) : (
        <ul className="panel divide-y divide-border overflow-hidden">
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
  );
}
