import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Swords } from "lucide-react";
import { z } from "zod";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { GameChips } from "@/components/mc/game-picker";
import { LfgCard, LfgCreateDialog } from "@/components/mc/lfg";
import { lfgQuery } from "@/lib/data";

const searchSchema = z.object({ game: fallback(z.string(), "").default("") });

export const Route = createFileRoute("/_authenticated/takim")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Takım bul — MarkChat" },
      { name: "description", content: "Oyun, seviye ve saate göre takım arkadaşı ilanları." },
      { property: "og:title", content: "Takım bul — MarkChat" },
      { property: "og:description", content: "Oyun, seviye ve saate göre takım arkadaşı ilanları." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TeamPage,
});

function TeamPage() {
  const { game } = Route.useSearch();
  const listings = useQuery(lfgQuery(game));
  const openCount = listings.data?.filter((l) => l.is_open).length ?? 0;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold">Takım bul</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {listings.isSuccess ? `${openCount} açık ilan` : "İlanlar yükleniyor…"}
          </p>
        </div>
        <LfgCreateDialog />
      </div>

      <GameChips
        active={game}
        render={(g, className, label) => (
          <Link key={label} to="/takim" search={{ game: g }} className={className}>
            {label}
          </Link>
        )}
      />

      {listings.isPending ? (
        <ListSkeleton />
      ) : listings.isError ? (
        <LoadError onRetry={() => void listings.refetch()} />
      ) : listings.data.length === 0 ? (
        <EmptyState
          icon={Swords}
          title={game ? `${game} için ilan yok` : "Henüz ilan yok"}
          text="İlk ilanı vererek takımını kurmaya başla. Uygun oyuncular sana mesaj atar."
        />
      ) : (
        <div className="space-y-4">
          {listings.data.map((l) => (
            <LfgCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
