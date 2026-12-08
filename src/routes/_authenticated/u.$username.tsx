import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Flame, Gamepad2, MessageCircle, Monitor, Settings, UserX } from "lucide-react";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { FollowButton } from "@/components/mc/follow-button";
import { PostCard } from "@/components/mc/post-card";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { postsQuery, profilePageQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/u/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `@${params.username} — MarkChat` },
      { name: "description", content: `@${params.username} oyuncusunun MarkChat profili.` },
      { property: "og:title", content: `@${params.username} — MarkChat` },
      { property: "og:description", content: `@${params.username} oyuncusunun MarkChat profili.` },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center">
      <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function ProfilePage() {
  const me = useMe();
  const { username } = Route.useParams();
  const page = useQuery(profilePageQuery(me.id, username));
  const profileId = page.data?.profile.id;
  const posts = useQuery({
    ...postsQuery(me.id, { scope: "all", game: "", authorId: profileId ?? "" }),
    enabled: Boolean(profileId),
  });

  if (page.isPending) {
    return (
      <div className="mx-auto max-w-2xl">
        <ListSkeleton rows={2} />
      </div>
    );
  }
  if (page.isError) {
    return (
      <div className="mx-auto max-w-2xl">
        <LoadError onRetry={() => void page.refetch()} />
      </div>
    );
  }
  if (!page.data) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState icon={UserX} title="Oyuncu bulunamadı" text={`@${username} adında bir oyuncu yok.`}>
          <Link to="/kesfet" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Oyuncuları keşfet
          </Link>
        </EmptyState>
      </div>
    );
  }

  const { profile, followers, following, posts: postCount, followedByMe } = page.data;
  const isMe = profile.id === me.id;
  const joined = new Date(profile.created_at).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="panel overflow-hidden">
        <div className="relative h-28 bg-ember-gradient sm:h-36">
          <div className="absolute inset-0 bg-linear-to-t from-card/80 to-transparent" />
        </div>
        <div className="px-4 pb-5 sm:px-6">
          <div className="-mt-12 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
            <UserAvatar person={profile} className="size-24 text-3xl ring-4 ring-card" />
            <div className="flex flex-wrap justify-end gap-2 pb-1">
              {isMe ? (
                <Button asChild variant="secondary" size="sm" className="rounded-full font-semibold">
                  <Link to="/ayarlar">
                    <Settings /> Profili düzenle
                  </Link>
                </Button>
              ) : (
                <>
                  <FollowButton targetId={profile.id} following={followedByMe} />
                  <Button asChild variant="secondary" size="sm" className="rounded-full font-semibold">
                    <Link to="/mesajlar/$userId" params={{ userId: profile.id }}>
                      <MessageCircle /> Mesaj
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>

          <h1 className="mt-3 break-words text-2xl font-bold">{profile.display_name || profile.username}</h1>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          {profile.bio ? (
            <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{profile.bio}</p>
          ) : isMe ? (
            <p className="mt-3 text-sm text-muted-foreground">Kendini tanıtan kısa bir yazı ekle.</p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            {profile.platform ? (
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="size-3.5 text-primary" /> {profile.platform}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-primary" /> {joined} tarihinde katıldı
            </span>
          </div>

          {profile.favorite_games.length > 0 ? (
            <div className="mt-4">
              <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Oynadığı oyunlar
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {profile.favorite_games.map((g) => (
                  <Link
                    key={g}
                    to="/akis"
                    search={{ game: g }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20"
                  >
                    <Gamepad2 className="size-3.5" /> {g}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-5 grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-background/40 py-3">
            <Stat value={postCount} label="Gönderi" />
            <Stat value={followers} label="Takipçi" />
            <Stat value={following} label="Takip" />
          </div>
        </div>
      </section>

      <h2 className="pt-1 text-lg font-bold">Gönderiler</h2>
      {posts.isPending ? (
        <ListSkeleton rows={2} />
      ) : posts.isError ? (
        <LoadError onRetry={() => void posts.refetch()} />
      ) : posts.data.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="Henüz gönderi yok"
          text={isMe ? "İlk gönderini akıştan paylaşabilirsin." : "Bu oyuncu henüz bir şey paylaşmadı."}
        >
          {isMe ? (
            <Link to="/akis" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              Akışa git
            </Link>
          ) : null}
        </EmptyState>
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
