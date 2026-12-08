import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Flame } from "lucide-react";

import { trendingGamesQuery } from "@/lib/data";

export function TrendingGames() {
  const { data, isPending } = useQuery(trendingGamesQuery);
  return (
    <section className="panel p-5" aria-labelledby="trending-title">
      <h2 id="trending-title" className="flex items-center gap-2 text-base font-bold">
        <Flame className="size-4 text-primary" /> Gündemdeki oyunlar
      </h2>
      {isPending ? (
        <div className="mt-4 space-y-2">
          <div className="h-8 animate-pulse rounded-lg bg-muted" />
          <div className="h-8 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : !data || data.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Henüz oyun etiketiyle paylaşım yapılmadı. Gündemi ilk sen başlat.
        </p>
      ) : (
        <ol className="mt-3 space-y-1">
          {data.map((item, index) => (
            <li key={item.game}>
              <Link
                to="/akis"
                search={{ game: item.game }}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-accent"
              >
                <span className="font-display text-lg font-bold text-primary tabular-nums">{index + 1}</span>
                <span className="truncate font-semibold">{item.game}</span>
                <span className="text-xs text-muted-foreground">{item.count} gönderi</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
