import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCheck, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { markThreadRead, profileByIdQuery, sendMessage, threadQuery } from "@/lib/data";
import { clockTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/mesajlar/$userId")({
  head: () => ({
    meta: [
      { title: "Sohbet — MarkChat" },
      { name: "description", content: "Birebir sohbet." },
      { property: "og:title", content: "Sohbet — MarkChat" },
      { property: "og:description", content: "Birebir sohbet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ThreadPage,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ThreadPage() {
  const me = useMe();
  const { userId } = Route.useParams();
  const valid = UUID.test(userId) && userId !== me.id;
  const queryClient = useQueryClient();
  const other = useQuery({ ...profileByIdQuery(userId), enabled: valid });
  const thread = useQuery({ ...threadQuery(me.id, userId), enabled: valid });
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const messageCount = thread.data?.length ?? 0;
  const lastIncomingUnread = thread.data?.some((m) => m.recipient_id === me.id && !m.read_at) ?? false;

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messageCount]);

  useEffect(() => {
    if (!lastIncomingUnread) return;
    void markThreadRead(me.id, userId).then(() =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["unread"] }),
        queryClient.invalidateQueries({ queryKey: ["conversations"] }),
      ]),
    );
  }, [lastIncomingUnread, me.id, userId, queryClient]);

  const send = useMutation({
    mutationFn: (content: string) => sendMessage(me.id, userId, content),
    onSuccess: () => {
      setText("");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["thread", me.id, userId] }),
        queryClient.invalidateQueries({ queryKey: ["conversations"] }),
      ]);
    },
    onError: () => toast.error("Mesaj gönderilemedi"),
  });
  const trimmed = text.trim();

  if (!valid || (other.isSuccess && !other.data)) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState icon={Send} title="Sohbet bulunamadı" text="Bu oyuncu artık burada değil ya da bağlantı hatalı.">
          <Link to="/mesajlar" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Mesajlara dön
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="panel mx-auto flex h-[calc(100dvh-11.5rem)] max-w-2xl flex-col overflow-hidden lg:h-[calc(100dvh-3rem)]">
      <header className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-3 border-b border-border px-3 py-3">
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link to="/mesajlar" aria-label="Mesajlara dön">
            <ArrowLeft />
          </Link>
        </Button>
        {other.data ? (
          <>
            <UserAvatar person={other.data} />
            <Link to="/u/$username" params={{ username: other.data.username }} className="min-w-0 hover:text-primary">
              <h1 className="truncate font-sans text-base font-bold">{other.data.display_name || other.data.username}</h1>
              <p className="truncate text-xs text-muted-foreground">@{other.data.username}</p>
            </Link>
          </>
        ) : (
          <div className="col-span-2 h-10 animate-pulse rounded-lg bg-muted" />
        )}
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4" aria-live="polite">
        {thread.isPending ? (
          <ListSkeleton rows={1} />
        ) : thread.isError ? (
          <LoadError onRetry={() => void thread.refetch()} />
        ) : thread.data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Henüz mesaj yok. İlk mesajı göndererek sohbeti başlat.
          </p>
        ) : (
          thread.data.map((m) => {
            const mine = m.sender_id === me.id;
            return (
              <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                    mine ? "rounded-br-sm bg-ember-gradient text-primary-foreground" : "rounded-bl-sm bg-secondary",
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  <p
                    className={cn(
                      "mt-1 flex items-center justify-end gap-1 text-[10px]",
                      mine ? "text-primary-foreground/75" : "text-muted-foreground",
                    )}
                  >
                    <time dateTime={m.created_at}>{clockTime(m.created_at)}</time>
                    {mine && m.read_at ? <CheckCheck className="size-3" aria-label="Okundu" /> : null}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>

      <form
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmed && !send.isPending) send.mutate(trimmed);
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          placeholder="Mesaj yaz…"
          aria-label="Mesaj yaz"
          className="h-11 w-full rounded-full border border-input bg-secondary px-4 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!trimmed || send.isPending}
          aria-label="Mesajı gönder"
          className="size-11 rounded-full bg-ember-gradient shadow-glow"
        >
          <Send />
        </Button>
      </form>
    </div>
  );
}
