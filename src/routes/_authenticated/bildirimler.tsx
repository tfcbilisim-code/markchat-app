import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";

import { EmptyState } from "@/components/mc/empty-state";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { markNotificationsSeen, meQuery, notificationsQuery, notificationsSeenQuery, type NotificationItem } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { ChatListSkeleton } from "@/components/mc/skeletons";
import { isGuestMode } from "@/lib/guest-access";

export const Route = createFileRoute("/_authenticated/bildirimler")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await Promise.all([
      context.queryClient.ensureQueryData(notificationsQuery(me.id)),
      context.queryClient.ensureQueryData(notificationsSeenQuery(me.id)),
    ]);
  },
  head: () => pageHead("Bildirimler", "Takipler, beğeniler, yorumlar, jeton hediyeleri ve NFT satışların."),
  component: NotificationsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function describe(item: NotificationItem): string {
  switch (item.kind) {
    case "follow":
      return "seni takip etmeye başladı";
    case "like":
      return "gönderini beğendi";
    case "comment":
      return `gönderine yorum yaptı: ${item.text ?? ""}`;
    case "post":
      return "yeni bir gönderi paylaştı";
    case "gift":
      return `sana ${item.amount ?? 0} jeton hediye etti`;
    case "sale":
      return `"${item.text ?? "NFT"}" adlı NFT'ni ${item.amount ?? 0} jetona satın aldı`;
  }
}

function NotificationsPage() {
  const me = useMe();
  const guest = isGuestMode();
  const queryClient = useQueryClient();
  const itemsQuery = useQuery({ ...notificationsQuery(me.id), enabled: !guest });
  const seenQuery = useQuery({ ...notificationsSeenQuery(me.id), enabled: !guest });
  const items = itemsQuery.data ?? [];
  const seen = seenQuery.data ?? null;
  // Keep what was new when the page opened highlighted, while the badge clears.
  const [seenOnOpen] = useState(seen);
  useEffect(() => {
    if (guest) return;
    let active = true;
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [me.id, queryClient]);
  const isNew = (item: NotificationItem) => !seenOnOpen || Date.parse(item.createdAt) > Date.parse(seenOnOpen);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Bildirimler</h1>
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="Henüz bildirimin yok" text="Biri seni takip ettiğinde, gönderini beğendiğinde ya da yorum yaptığında burada görürsün." />
      ) : (
        <ul className="panel divide-y divide-border overflow-hidden">
          {items.map((item) => {
            const name = item.person.username;
            const body = (
              <>
                <UserAvatar person={item.person} className="size-11" />
                <span className="min-w-0">
                  <span className="block break-words text-sm"><strong>{name}</strong> {describe(item)}</span>
                  <time dateTime={item.createdAt} className="block text-xs text-muted-foreground">{timeAgo(item.createdAt)}</time>
                </span>
                {isNew(item) ? <span className="size-2.5 shrink-0 rounded-full bg-primary"><span className="sr-only">Yeni</span></span> : <span />}
              </>
            );
            const row = cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-secondary", isNew(item) && "bg-primary/10");
            return (
              <li key={item.id}>
                {item.postId ? (
                  <Link to="/gonderi/$postId" params={{ postId: item.postId }} className={row}>{body}</Link>
                ) : item.kind === "sale" ? (
                  <Link to="/nft" search={{ tab: "pazar" }} className={row}>{body}</Link>
                ) : (
                  <Link to="/u/$username" params={{ username: item.person.username }} className={row}>{body}</Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
