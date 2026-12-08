import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { conversationsQuery } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/mesajlar/")({
  head: () => ({
    meta: [
      { title: "Mesajlar — MarkChat" },
      { name: "description", content: "Oyuncularla birebir sohbetlerin." },
      { property: "og:title", content: "Mesajlar — MarkChat" },
      { property: "og:description", content: "Oyuncularla birebir sohbetlerin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InboxPage,
});

function InboxPage() {
  const me = useMe();
  const conversations = useQuery(conversationsQuery(me.id));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Mesajlar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sohbetlerini yalnızca sen ve yazıştığın kişi görür.</p>
      </div>

      {conversations.isPending ? (
        <ListSkeleton rows={2} />
      ) : conversations.isError ? (
        <LoadError onRetry={() => void conversations.refetch()} />
      ) : conversations.data.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="Henüz sohbetin yok"
          text="Bir oyuncunun profiline gidip mesaj atarak ilk sohbetini başlat."
        >
          <Link to="/kesfet" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Oyuncu bul
          </Link>
        </EmptyState>
      ) : (
        <ul className="panel divide-y divide-border overflow-hidden">
          {conversations.data.map(({ other, last, unread }) => (
            <li key={other.id}>
              <Link
                to="/mesajlar/$userId"
                params={{ userId: other.id }}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 hover:bg-accent/50"
              >
                <UserAvatar person={other} className="size-12" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{other.display_name || other.username}</span>
                  <span
                    className={cn(
                      "block truncate text-sm",
                      unread > 0 ? "font-semibold text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {last.sender_id === me.id ? "Sen: " : ""}
                    {last.content}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1.5">
                  <time dateTime={last.created_at} className="text-xs text-muted-foreground">
                    {timeAgo(last.created_at)}
                  </time>
                  {unread > 0 ? (
                    <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] font-bold leading-5 text-primary-foreground shadow-glow">
                      {unread}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
