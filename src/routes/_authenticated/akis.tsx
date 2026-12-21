import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Box, Compass, Flame } from "lucide-react";
import { z } from "zod";

import { DiscoverFeed } from "@/components/mc/discover-feed";
import { HomeTop } from "@/components/mc/home-top";
import { openComposer } from "@/lib/compose";
import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { GameChips } from "@/components/mc/game-picker";
import { RoomFeedCard } from "@/components/mc/game-rooms";
import { PostCard } from "@/components/mc/post-card";
import { MobileFeedGestures } from "@/components/mc/mobile-feed-gestures";
import { useMe } from "@/components/mc/use-me";
import { gameRoomsQuery, postsQuery, type GameRoomView, type PostView } from "@/lib/data";
import { mixDiscover } from "@/lib/discover";
import { cn } from "@/lib/utils";
import { hapticTap } from "@/lib/mobile-gestures";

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

type FeedItem = { key: string; post: PostView } | { key: string; room: GameRoomView };

const TABS = [["all", "Herkes"], ["following", "Takip"], ["discover", "Keşfet"], ["minecraft", "Minecraft"]] as const;

function FeedPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const { tab, game } = Route.useSearch();
  const scope = TABS.find(([key]) => key === tab)?.[0] ?? "all";
  const postScope = scope === "following" ? "following" : "all";
  const filesOnly = scope === "minecraft";
  const posts = useQuery({ ...postsQuery(me.id, filesOnly ? { scope: "all", game: "", filesOnly: true } : { scope: postScope, game }), enabled: scope !== "discover" });

  // "Herkes" without a game filter also carries the live rooms, as cards between the posts.
  const rooms = useQuery(gameRoomsQuery);
  const liveRooms = scope === "all" && !game ? (rooms.data ?? []).slice(0, 6) : [];

  async function refreshFeed() {
    await queryClient.refetchQueries({
      type: "active",
      predicate: (query) => ["posts", "game-rooms", "events", "players", "trending-games"].includes(String(query.queryKey[0])),
    }, { throwOnError: true });
  }

  function swipeTab(step: number) {
    const next = TABS[TABS.findIndex(([key]) => key === scope) + step];
    if (!next) return;
    hapticTap();
    void navigate({ to: "/akis", search: (prev) => ({ ...prev, tab: next[0] }), replace: true });
  }

  const tabClass = (active: boolean) =>
    cn(
      "relative min-w-0 flex-1 py-3 text-center text-sm font-bold transition-colors",
      active ? "text-primary" : "text-muted-foreground hover:text-foreground",
    );

  const postList = posts.isPending ? (
    <ListSkeleton />
  ) : posts.isError ? (
    <LoadError onRetry={() => void posts.refetch()} />
  ) : posts.data.length === 0 && liveRooms.length === 0 ? (
    filesOnly ? (
      <EmptyState icon={Box} title="Henüz Minecraft paylaşımı yok" text="Dünyanı ya da modunu ilk sen paylaş; gönderi olarak akışta görünür.">
        <button type="button" onClick={() => openComposer("minecraft")} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Dünya / mod paylaş</button>
      </EmptyState>
    ) : game ? (
      <EmptyState icon={Flame} title={`${game} için henüz gönderi yok`} text="Bu oyunla ilgili ilk paylaşımı sen yap.">
        <Link to="/akis" search={(prev) => ({ ...prev, game: "" })} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary">
          Filtreyi kaldır
        </Link>
      </EmptyState>
    ) : scope === "following" ? (
      <EmptyState icon={Compass} title="Takip akışın boş" text="Oyuncuları takip ettiğinde paylaşımları burada görünür.">
        <Link to="/kesfet" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
          Oyuncuları keşfet
        </Link>
      </EmptyState>
    ) : (
      <EmptyState icon={Flame} title="Akış seni bekliyor" text="Henüz kimse paylaşım yapmadı. Alttaki + düğmesiyle ilk gönderiyi sen paylaş." />
    )
  ) : (
    <div className="space-y-4">
      {mixDiscover<FeedItem>(
        posts.data.map((post) => ({ key: `p${post.id}`, post })),
        [liveRooms.map((room) => ({ key: `r${room.id}`, room }))],
      ).map((item) => ("post" in item ? <PostCard key={item.key} post={item.post} /> : <RoomFeedCard key={item.key} room={item.room} />))}
    </div>
  );

  return (
    <MobileFeedGestures onRefresh={refreshFeed} onSwipe={swipeTab}>
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="sr-only">Akış</h1>
      <HomeTop />

      <div className="panel flex overflow-hidden shadow-tile" role="tablist" aria-label="Akış türü">
        {TABS.map(([key, label]) => (
          <Link key={key} to="/akis" search={(prev) => ({ ...prev, tab: key })} role="tab" aria-selected={scope === key} onClick={hapticTap} className={tabClass(scope === key)}>
            {label}
            {scope === key ? <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary" /> : null}
          </Link>
        ))}
      </div>

      {filesOnly ? null : <GameChips
        active={game}
        render={(g, className, label) => (
          <Link key={label} to="/akis" search={(prev) => ({ ...prev, game: g })} className={className}>
            {label}
          </Link>
        )}
      />}
      {scope === "discover" ? <DiscoverFeed game={game} /> : postList}
    </div>
    </MobileFeedGestures>
  );
}
