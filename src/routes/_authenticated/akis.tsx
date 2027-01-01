import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Box, Compass, Flame, X } from "lucide-react";
import { z } from "zod";

import { HomeTop } from "@/components/mc/home-top";
import { openComposer } from "@/lib/compose";
import { EmptyState } from "@/components/mc/empty-state";
import { FeedSkeleton } from "@/components/mc/skeletons";
import { RoomFeedCard } from "@/components/mc/game-rooms";
import { PostCard } from "@/components/mc/post-card";
import { MobileFeedGestures } from "@/components/mc/mobile-feed-gestures";
import { useMe } from "@/components/mc/use-me";
import { gameRoomsQuery, postsQuery, type GameRoomView, type PostView } from "@/lib/data";
import { mixDiscover } from "@/lib/discover";
import { isGuestMode } from "@/lib/guest-access";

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

/** Home feed cards run edge to edge on phones, with a shadow under each one. */
const BLEED = "-mx-4 shadow-feed lg:mx-0 [&>article]:rounded-none [&>article]:border-x-0 [&>article]:shadow-none lg:[&>article]:rounded-(--radius) lg:[&>article]:border-x";

type FeedItem = { key: string; post: PostView } | { key: string; room: GameRoomView };

/** The home screen shows no tabs; links from elsewhere can still narrow the feed, and the line above the feed says so. */
const NARROWED: Record<string, string> = { gonderiler: "Tüm gönderiler", following: "Takip ettiklerinin gönderileri", minecraft: "Minecraft dünya ve mod paylaşımları" };

function FeedPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const { tab, game } = Route.useSearch();
  const scope = tab === "following" || tab === "minecraft" ? tab : "all";
  // The plain home address shows the sectioned home screen; "Daha Fazla" and filters open the full post list.
  const home = scope === "all" && !game && tab !== "gonderiler";
  const postScope = scope === "following" ? "following" : "all";
  const filesOnly = scope === "minecraft";
  const guest = isGuestMode();
  const posts = useQuery({
    ...postsQuery(me.id, filesOnly ? { scope: "all", game: "", filesOnly: true } : { scope: postScope, game }),
    enabled: !guest && !home,
  });

  // The unfiltered home feed carries everything: posts, feed videos (posts with a video) and the live rooms between them.
  const rooms = useQuery({ ...gameRoomsQuery, enabled: !guest && !home });
  const liveRooms = !guest && scope === "all" && !game ? (rooms.data ?? []).slice(0, 6) : [];

  async function refreshFeed() {
    await queryClient.refetchQueries({
      predicate: (query) => ["posts", "game-rooms", "events", "players", "trending-games"].includes(String(query.queryKey[0])),
    }, { throwOnError: true });
  }

  const postList = guest || posts.isPending || posts.isError ? (
    <FeedSkeleton />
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
    <div className="space-y-6">
      {mixDiscover<FeedItem>(
        posts.data.map((post) => ({ key: `p${post.id}`, post })),
        [liveRooms.map((room) => ({ key: `r${room.id}`, room }))],
      ).map((item) => (
        <div key={item.key} className={BLEED}>{"post" in item ? <PostCard post={item.post} /> : <RoomFeedCard room={item.room} />}</div>
      ))}
    </div>
  );

  const narrowed = game ? `${game} gönderileri` : NARROWED[tab === "gonderiler" ? "gonderiler" : scope];
  return (
    <MobileFeedGestures onRefresh={refreshFeed} onSwipe={() => undefined}>
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="sr-only">Akış</h1>
      {home ? <HomeTop /> : null}
      {!home && narrowed ? (
        <p className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm font-semibold">
          <span className="truncate">{narrowed}</span>
          <Link to="/akis" search={{ tab: "all", game: "" }} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary"><X className="size-3.5" aria-hidden="true" />Tümünü göster</Link>
        </p>
      ) : null}
      {home ? null : postList}
    </div>
    </MobileFeedGestures>
  );
}
