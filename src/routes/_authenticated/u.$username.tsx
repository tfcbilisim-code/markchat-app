import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Coins, Flame, Gamepad2, MessageCircle, Monitor, Settings, Trophy, UserX } from "lucide-react";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { FollowButton } from "@/components/mc/follow-button";
import { PostCard } from "@/components/mc/post-card";
import { useMe } from "@/components/mc/use-me";
import { useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { ProfilePet } from "@/components/mc/profile-pet";
import { Button } from "@/components/ui/button";
import { postsQuery, profilePageQuery, walletQuery, xpQuery } from "@/lib/data";
import { levelProgress, XP_RULES } from "@/lib/levels";
import { cn } from "@/lib/utils";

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
  const xp = useQuery({ ...xpQuery(profileId ?? ""), enabled: Boolean(profileId) });
  const coverUrl = useMediaUrl(page.data?.profile.cover_url);
  const wallet = useQuery({ ...walletQuery(me.id), enabled: profileId === me.id });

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
  const progress = xp.data === undefined ? null : levelProgress(xp.data);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <section className="panel overflow-hidden">
        <div className="relative h-36 bg-ember-gradient sm:h-48">
          {coverUrl ? <img src={coverUrl} alt="" className="absolute inset-0 size-full object-cover" /> : null}
          <div className="absolute inset-0 bg-linear-to-t from-card/80 to-transparent" />
        </div>
        <div className="px-4 pb-5 sm:px-6">
          <div className="-mt-12 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
            <UserAvatar
              person={profile}
              className={cn("size-24 text-3xl ring-4 ring-card", profile.avatar_frame ? "ml-5" : "")}
            />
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

          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <h1 className="min-w-0 break-words text-2xl font-bold">{profile.display_name || profile.username}</h1>
            {progress ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ember-gradient px-2.5 py-1 text-xs font-bold text-primary-foreground">
                <Trophy className="size-3.5" /> Seviye {progress.level}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          {profile.profile_pet ? <div aria-label="Profil peti" className="mt-4 flex items-center gap-3 border-b border-border pb-4"><ProfilePet id={profile.profile_pet} className="size-20" /><span className="text-sm font-semibold">Profil arkadaşım</span></div> : null}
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

          {progress ? (
            <div id="seviye" className="mt-5 scroll-mt-20 rounded-xl border border-border bg-background/40 p-3.5">
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="font-bold">Seviye {progress.level}</span>
                <span className="tabular-nums text-muted-foreground">
                  {progress.into} / {progress.span} XP
                </span>
              </div>
              <div
                className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Sonraki seviyeye ilerleme"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
              >
                <div className="h-full rounded-full bg-ember-gradient" style={{ width: `${progress.percent}%` }} />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>Toplam {xp.data} XP</span>
                {isMe && wallet.data ? (
                  <Link to="/magaza" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                    <Coins className="size-3.5" /> {Math.max(0, wallet.data.balance)} jeton · Çerçeve mağazası
                  </Link>
                ) : null}
              </div>
              {isMe ? (
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer font-semibold text-primary">Nasıl XP ve jeton kazanılır?</summary>
                  <p className="mt-2 text-muted-foreground">Kazandığın her XP sana 1 jeton da verir.</p>
                  <ul className="mt-2 space-y-1 text-muted-foreground">
                    {XP_RULES.map((rule) => (
                      <li key={rule.label} className="flex justify-between gap-3">
                        <span>{rule.label}</span>
                        <span className="font-semibold tabular-nums text-foreground">+{rule.xp} XP</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-background/40 py-3">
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
