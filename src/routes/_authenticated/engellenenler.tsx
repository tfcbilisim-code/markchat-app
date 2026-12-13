import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Ban } from "lucide-react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { blockedPlayersQuery, meQuery, setBlocked } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/engellenenler")({
  head: () => pageHead("Engellenenler", "Engellediğin oyuncuları gör ve engeli kaldır."),
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(blockedPlayersQuery(me.id));
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: BlockedPage,
});

function BlockedPage() {
  const me = useMe();
  const client = useQueryClient();
  const { data: blocked } = useSuspenseQuery(blockedPlayersQuery(me.id));
  const unblock = useMutation({
    mutationFn: (id: string) => setBlocked(me.id, id, false),
    onSuccess: async () => {
      toast.success("Engel kaldırıldı");
      await Promise.all(["profile-relation", "profile", "posts", "players", "game-rooms"].map((key) => client.invalidateQueries({ queryKey: [key] })));
    },
    onError: (e) => toast.error(e.message || "Engel kaldırılamadı"),
  });
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="flex items-center gap-3">
        <SidebarIcon name="menu-blocked" className="size-11" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Engellenenler</h1>
          <p className="text-sm text-muted-foreground">Engellediğin oyuncular seni takip edemez, sana mesaj atamaz; gönderilerini görmezsin.</p>
        </div>
      </header>
      {blocked.length === 0 ? (
        <p className="panel px-6 py-12 text-center text-muted-foreground">Kimseyi engellemedin. Bir oyuncuyu profilindeki üç nokta menüsünden engelleyebilirsin.</p>
      ) : (
        <ul className="space-y-2">
          {blocked.map((person) => (
            <li key={person.id} className="panel grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
              <Link to="/u/$username" params={{ username: person.username }} search={{ tab: "hakkinda" }} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <UserAvatar person={person} className="size-11" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{person.display_name || person.username}</span>
                  <span className="block truncate text-xs text-muted-foreground">@{person.username}</span>
                </span>
              </Link>
              <Button variant="secondary" size="sm" disabled={unblock.isPending} onClick={() => unblock.mutate(person.id)}><Ban />Engeli kaldır</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
