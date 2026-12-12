import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Compass, Flame } from "lucide-react";
import { z } from "zod";

import { LiveNow } from "@/components/mc/live-now";
import { HomeShowcase } from "@/components/mc/home-showcase";
import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { GameChips } from "@/components/mc/game-picker";
import { PostCard } from "@/components/mc/post-card";
import { useMe } from "@/components/mc/use-me";
import { postsQuery } from "@/lib/data";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  tab: fallback(z.string(), "all").default("all"),
  game: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/_authenticated/akis")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Akış — MarkChat" },
      { name: "description", content: "Oyuncuların en yeni paylaşımları." },
      { property: "og:title", content: "Akış — MarkChat" },
      { property: "og:description", content: "Oyuncuların en yeni paylaşımları." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FeedPage,
});

function FeedPage() {
  const me = useMe();
  const { tab, game } = Route.useSearch();
  const scope = tab === "following" ? "following" : "all";
  const posts = useQuery(postsQuery(me.id, { scope, game }));

  const tabClass = (active: boolean) =>
    cn(
      "relative flex-1 py-3 text-center text-sm font-bold transition-colors",
      active ? "text-primary" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="sr-only">Akış</h1>
      <HomeShowcase />
      <LiveNow />

      <div className="panel flex overflow-hidden" role="tablist" aria-label="Akış türü">
        <Link
          to="/akis"
          search={(prev) => ({ ...prev, tab: "all" })}
          role="tab"
          aria-selected={scope === "all"}
          className={tabClass(scope === "all")}
        >
          Herkes
          {scope === "all" ? <span className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-ember-gradient" /> : null}
        </Link>
        <Link
          to="/akis"
          search={(prev) => ({ ...prev, tab: "following" })}
          role="tab"
          aria-selected={scope === "following"}
          className={tabClass(scope === "following")}
        >
          Takip ettiklerim
          {scope === "following" ? (
            <span className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-ember-gradient" />
          ) : null}
        </Link>
      </div>

      <GameChips
        active={game}
        render={(g, className, label) => (
          <Link key={label} to="/akis" search={(prev) => ({ ...prev, game: g })} className={className}>
            {label}
          </Link>
        )}
      />

      {posts.isPending ? (
        <ListSkeleton />
      ) : posts.isError ? (
        <LoadError onRetry={() => void posts.refetch()} />
      ) : posts.data.length === 0 ? (
        game ? (
          <EmptyState icon={Flame} title={`${game} için henüz gönderi yok`} text="Bu oyunla ilgili ilk paylaşımı sen yap.">
            <Link
              to="/akis"
              search={(prev) => ({ ...prev, game: "" })}
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary"
            >
              Filtreyi kaldır
            </Link>
          </EmptyState>
        ) : scope === "following" ? (
          <EmptyState
            icon={Compass}
            title="Takip akışın boş"
            text="Oyuncuları takip ettiğinde paylaşımları burada görünür."
          >
            <Link to="/kesfet" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              Oyuncuları keşfet
            </Link>
          </EmptyState>
        ) : (
          <EmptyState
            icon={Flame}
            title="Akış seni bekliyor"
            text="Henüz kimse paylaşım yapmadı. Alttaki + düğmesiyle ilk gönderiyi sen paylaş."
          />
        )
      ) : (
        <div className="space-y-4">
          {posts.data.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
