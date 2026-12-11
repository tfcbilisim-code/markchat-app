import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { leaderboardQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { levelFromXp } from "@/lib/levels";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/skor")({
  loader: ({ context }) => context.queryClient.ensureQueryData(leaderboardQuery),
  head: () => pageHead("Skor Tahtası", "MarkChat'te en çok XP kazanan oyuncular."),
  component: Leaderboard,
});

function Leaderboard() {
  const me = useMe();
  const { data: rows } = useSuspenseQuery(leaderboardQuery);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex items-center gap-3">
        <SidebarIcon name="menu-scoreboard" className="size-10" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Skor Tahtası</h1>
          <p className="text-sm text-muted-foreground">En çok XP kazanan ilk 50 oyuncu.</p>
        </div>
      </header>
      <ol className="panel divide-y divide-border">
        {rows.map((row, index) => (
          <li key={row.id}>
            <Link
              to="/u/$username"
              params={{ username: row.username }}
              className={cn("grid grid-cols-[2.5rem_auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-accent/40", row.id === me.id && "bg-primary/10")}
            >
              <span className={cn("text-center text-lg font-bold tabular-nums", index < 3 ? "text-primary" : "text-muted-foreground")}>{index + 1}</span>
              <UserAvatar person={row} className="size-10" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{row.display_name || row.username}{row.id === me.id ? " (sen)" : ""}</span>
                <span className="block truncate text-xs text-muted-foreground">@{row.username} · Seviye {levelFromXp(row.xp)}</span>
              </span>
              <span className="text-sm font-bold tabular-nums">{row.xp.toLocaleString("tr-TR")} XP</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
