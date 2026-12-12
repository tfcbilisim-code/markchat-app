import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { CalendarDays, Flame, Gamepad2, Heart, MessageCircle, Monitor, Pencil, Star, UserX } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { AdminActions } from "@/components/mc/admin-actions";
import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { FollowButton } from "@/components/mc/follow-button";
import { GiftJetons } from "@/components/mc/gift-jetons";
import { UserBadges } from "@/components/mc/user-badges";
import { PostCard } from "@/components/mc/post-card";
import { useMe } from "@/components/mc/use-me";
import { useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { LevelBar } from "@/components/mc/level-bar";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { ProfilePet } from "@/components/mc/profile-pet";
import { Button } from "@/components/ui/button";
import { gameAccountsQuery, postsQuery, profilePageQuery, updateProfile, walletQuery, xpQuery } from "@/lib/data";
import { decorationById } from "@/lib/decorations";
import { levelProgress, XP_RULES } from "@/lib/levels";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ tab: fallback(z.string(), "hakkinda").default("hakkinda") });

export const Route = createFileRoute("/_authenticated/u/$username")({
  validateSearch: zodValidator(searchSchema),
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
      <p className="text-2xl font-bold tabular-nums text-primary">{value}</p>
      <p className="text-sm text-foreground/85">{label}</p>
    </div>
  );
}

const TAB = "border-b-2 border-transparent px-2 py-3 text-center text-sm font-bold text-muted-foreground";
const TAB_ON = "border-primary text-primary";

function ProfilePage() {
  const me = useMe();
  const { username } = Route.useParams();
  const { tab } = Route.useSearch();
  const showPosts = tab === "gonderiler";
  const page = useQuery(profilePageQuery(me.id, username));
  const profileId = page.data?.profile.id;
  const posts = useQuery({
    ...postsQuery(me.id, { scope: "all", game: "", authorId: profileId ?? "" }),
    enabled: Boolean(profileId),
  });
  const xp = useQuery({ ...xpQuery(profileId ?? ""), enabled: Boolean(profileId) });
  const gameAccounts = useQuery({ ...gameAccountsQuery(profileId ?? ""), enabled: Boolean(profileId) });
  const coverUrl = useMediaUrl(page.data?.profile.cover_url);
  const wallet = useQuery({ ...walletQuery(me.id), enabled: profileId === me.id });
  const queryClient = useQueryClient();
  const bestFriendChange = useMutation({
    mutationFn: (id: string | null) => updateProfile(me.id, { best_friend_id: id }),
    onSuccess: async (_, id) => {
      toast.success(id ? "En iyi arkadaşın olarak eklendi" : "En iyi arkadaşlıktan çıkarıldı");
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["me"] }), queryClient.invalidateQueries({ queryKey: ["profile"] })]);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "En iyi arkadaş kaydedilemedi"),
  });

  if (page.isPending) {
    return (
      <div className="mx-auto max-w-2xl p-4">
        <ListSkeleton rows={2} />
      </div>
    );
  }
  if (page.isError) {
    return (
      <div className="mx-auto max-w-2xl p-4">
        <LoadError onRetry={() => void page.refetch()} />
      </div>
    );
  }
  if (!page.data) {
    return (
      <div className="mx-auto max-w-2xl p-4">
        <EmptyState icon={UserX} title="Oyuncu bulunamadı" text={`@${username} adında bir oyuncu yok.`}>
          <Link to="/kesfet" search={{ q: "" }} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Oyuncuları keşfet
          </Link>
        </EmptyState>
      </div>
    );
  }

  const { profile, followers, following, posts: postCount, followedByMe, followsMe, bestFriend } = page.data;
  const decoration = decorationById(profile.profile_decoration);
  const isBestFriend = me.best_friend_id === profile.id;
  const isMe = profile.id === me.id;
  const joined = new Date(profile.created_at).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  const progress = xp.data === undefined ? null : levelProgress(xp.data);

  return (
    <div className="mx-auto w-full max-w-3xl pb-10">
      <section className="relative isolate overflow-hidden bg-secondary">
        {coverUrl ? <img src={coverUrl} alt="Profil arka planı" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-background via-background/35 to-transparent" />
        {decoration ? (
          <>
            <img src={decoration.url} alt={`Profil dekorasyonu: ${decoration.name}`} className="pointer-events-none absolute right-0 top-0 size-28 select-none sm:size-36" />
            <img src={decoration.url} alt="" aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-28 -scale-x-100 select-none sm:size-36" />
          </>
        ) : null}
        <div className="flex flex-col items-center px-4 pb-8 pt-20 text-center">
          <UserAvatar person={profile} className="size-20 text-2xl" />
          <h1 className="mt-10 flex w-full flex-wrap items-center justify-center gap-1.5 text-xl font-bold">
            <span className="min-w-0 break-words">{profile.display_name || profile.username}</span>
            <UserBadges userId={profile.id} full />
          </h1>
          <p className="mt-0.5 text-sm text-foreground/75">@{profile.username}</p>
          <div className="mt-5 grid w-full max-w-xs grid-cols-3 gap-2">
            <Stat value={postCount} label="Gönderi" />
            <Stat value={followers} label="Takipçi" />
            <Stat value={following} label="Takip" />
          </div>
          {progress ? (
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-4 py-1.5 text-sm font-bold">
              <Star className="size-5 fill-current text-nav-profile" aria-hidden="true" />
              <span><span className="sr-only">Seviye </span><span aria-hidden="true">Sv. </span>{progress.level}</span>
            </p>
          ) : null}
          {profile.profile_pet ? <div aria-label="Profil peti" className="mt-4"><ProfilePet id={profile.profile_pet} className="size-20" /></div> : null}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 px-4">
        {isMe ? (
          <>
            <Button asChild variant="secondary" className="h-12 min-w-0 rounded-xl text-base font-bold">
              <Link to="/magaza">
                <SidebarIcon name="coin" className="size-6" />
                <span className="truncate">Cüzdan · {wallet.data ? Math.max(0, wallet.data.balance).toLocaleString("tr-TR") : "—"}</span>
              </Link>
            </Button>
            <Button asChild className="h-12 min-w-0 rounded-xl bg-ember-gradient text-base font-bold">
              <Link to="/profil-duzenle"><Pencil /><span className="truncate">Profili Düzenle</span></Link>
            </Button>
          </>
        ) : (
          <>
            <FollowButton targetId={profile.id} following={followedByMe} />
            <Button asChild variant="secondary">
              <Link to="/mesajlar/$userId" params={{ userId: profile.id }}><MessageCircle />Mesaj</Link>
            </Button>
            <GiftJetons recipient={profile} mutual={followedByMe && followsMe} />
            <Button variant="secondary" className="min-w-0" disabled={bestFriendChange.isPending} aria-pressed={isBestFriend} onClick={() => bestFriendChange.mutate(isBestFriend ? null : profile.id)}>
              <Heart className={cn(isBestFriend && "fill-current text-primary")} />
              <span className="truncate">{isBestFriend ? "En iyi arkadaşın" : "En iyi arkadaş yap"}</span>
            </Button>
          </>
        )}
      </div>

      {isMe ? null : <AdminActions profile={profile} />}

      {bestFriend ? (
        <Link
          to="/u/$username"
          params={{ username: bestFriend.username }}
          aria-label={`En iyi arkadaş: ${bestFriend.display_name || bestFriend.username}`}
          className="mx-4 mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 hover:bg-primary/15"
        >
          <UserAvatar person={bestFriend} className="size-12" />
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-primary">{isMe ? "En iyi arkadaşım" : "En iyi arkadaşı"}</span>
            <span className="block truncate font-bold">{bestFriend.display_name || bestFriend.username}</span>
          </span>
          <Heart className="size-5 shrink-0 fill-current text-primary" aria-hidden="true" />
        </Link>
      ) : null}

      <nav aria-label="Profil sekmeleri" className="mx-4 mt-5 grid grid-cols-2 border-b border-border">
        <Link to="/u/$username" params={{ username }} search={{ tab: "hakkinda" }} replace className={cn(TAB, !showPosts && TAB_ON)} aria-current={!showPosts ? "page" : undefined}>Hakkında</Link>
        <Link to="/u/$username" params={{ username }} search={{ tab: "gonderiler" }} replace className={cn(TAB, showPosts && TAB_ON)} aria-current={showPosts ? "page" : undefined}>Gönderiler · {postCount}</Link>
      </nav>

      {showPosts ? (
        <div className="mt-5 px-4">
          {posts.isPending ? (
            <ListSkeleton rows={2} />
          ) : posts.isError ? (
            <LoadError onRetry={() => void posts.refetch()} />
          ) : posts.data.length === 0 ? (
            <EmptyState
              icon={Flame}
              title="Henüz gönderi yok"
              text={isMe ? "Alttaki + düğmesiyle ilk gönderini paylaşabilirsin." : "Bu oyuncu henüz bir şey paylaşmadı."}
            >
              {isMe ? (
                <Link to="/akis" search={{ tab: "all", game: "" }} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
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
      ) : (
        <div className="mt-5 space-y-4 px-4">
          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="text-base font-bold">Hakkında</h2>
            {profile.bio ? (
              <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{profile.bio}</p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">{isMe ? "Kendini tanıtan kısa bir yazı ekle." : "Bu oyuncu henüz kendini tanıtmadı."}</p>
            )}
          </section>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
            {profile.platform ? (
              <span className="inline-flex items-center gap-1.5"><Monitor className="size-4" /> {profile.platform}</span>
            ) : null}
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" /> {joined} tarihinde katıldı</span>
          </div>

          {xp.data !== undefined ? (
            <section id="seviye" className="scroll-mt-20 rounded-2xl border border-border bg-card p-4">
              <LevelBar xp={xp.data} />
              <p className="mt-2 text-xs text-muted-foreground">Toplam {xp.data} XP</p>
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
            </section>
          ) : null}

          {profile.favorite_games.length > 0 ? (
            <section>
              <h2 className="flex items-center gap-2 text-base font-bold"><Gamepad2 className="size-5 text-primary" /> Oynadığı oyunlar</h2>
              <ul className="mt-3 space-y-2">
                {profile.favorite_games.map((g) => {
                  const account = gameAccounts.data?.find((a) => a.game === g);
                  return (
                    <li key={g} className="rounded-xl border border-border bg-card px-4 py-3">
                      <Link to="/akis" search={{ tab: "all", game: g }} className="font-semibold text-primary hover:underline">{g}</Link>
                      {account ? (
                        <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm">
                          {account.game_name ? (<><dt className="text-muted-foreground">Oyun içi ad</dt><dd className="select-all break-all font-medium">{account.game_name}</dd></>) : null}
                          {account.game_uid ? (<><dt className="text-muted-foreground">ID</dt><dd className="select-all break-all font-medium">{account.game_uid}</dd></>) : null}
                        </dl>
                      ) : isMe ? (
                        <Link to="/oyunlarim" className="mt-1 block text-xs text-muted-foreground hover:text-foreground">Oyun içi adını ve ID'ni ekle</Link>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
