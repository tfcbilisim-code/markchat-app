import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Ban, CalendarDays, Flame, Gamepad2, Heart, MessageCircle, Monitor, Pencil, Star, UserX } from "lucide-react";
import { z } from "zod";

import { AdminActions } from "@/components/mc/admin-actions";
import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { FollowButton } from "@/components/mc/follow-button";
import { GameRoomCard } from "@/components/mc/game-rooms";
import { GiftJetons } from "@/components/mc/gift-jetons";
import { UserBadges } from "@/components/mc/user-badges";
import { PostCard } from "@/components/mc/post-card";
import { useBlockToggle } from "@/components/mc/profile-menu";
import { useMe } from "@/components/mc/use-me";
import { useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { LevelBar } from "@/components/mc/level-bar";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { ProfilePet } from "@/components/mc/profile-pet";
import { Button } from "@/components/ui/button";
import { gameAccountsQuery, userGameRoomsQuery, postsQuery, profilePageQuery, profileRelationQuery, walletQuery, xpQuery } from "@/lib/data";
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
      <p className="text-lg font-bold leading-tight tabular-nums">{value.toLocaleString("tr-TR")}</p>
      <p className="text-xs text-foreground/85">{label}</p>
    </div>
  );
}

const TAB = "shrink-0 whitespace-nowrap border-b-2 border-transparent py-3.5 text-base font-bold text-muted-foreground";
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
  const rooms = useQuery({ ...userGameRoomsQuery(profileId ?? ""), enabled: Boolean(profileId) });
  const coverUrl = useMediaUrl(page.data?.profile.cover_url);
  const aboutUrl = useMediaUrl(page.data?.profile.about_background_url);
  const wallet = useQuery({ ...walletQuery(me.id), enabled: profileId === me.id });
  const relation = useQuery({ ...profileRelationQuery(me.id, profileId ?? ""), enabled: Boolean(profileId) && profileId !== me.id });
  const block = useBlockToggle(profileId ?? "");
  const blocked = relation.data?.blocked ?? false;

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
  const isMe = profile.id === me.id;
  const joined = new Date(profile.created_at).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  const progress = xp.data === undefined ? null : levelProgress(xp.data);

  return (
    <div className="mx-auto w-full max-w-3xl pb-10">
      <section className="relative isolate overflow-hidden bg-secondary">
        {coverUrl ? <img src={coverUrl} alt="Profil arka planı" width={900} height={400} fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-background via-background/40 to-background/10" />
        {decoration ? (
          <>
            <img src={decoration.url} alt={`Profil dekorasyonu: ${decoration.name}`} className="pointer-events-none absolute right-0 top-0 size-28 select-none sm:size-36" />
            <img src={decoration.url} alt="" aria-hidden="true" className="pointer-events-none absolute left-0 top-0 size-28 -scale-x-100 select-none sm:size-36" />
          </>
        ) : null}
        <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 pb-5 pt-12 text-center">
          <UserAvatar person={profile} className="size-24 text-3xl" />
          <h1 className="mt-9 flex w-full flex-wrap items-center justify-center gap-1.5 text-2xl font-bold">
            <span className="min-w-0 break-words">{profile.display_name || profile.username}</span>
            <UserBadges userId={profile.id} full />
          </h1>
          <p className="mt-0.5 text-sm text-foreground/75">@{profile.username}</p>

          <div className="relative mt-7 w-full max-w-xs rounded-xl border border-border bg-background/75 backdrop-blur-sm">
            {progress ? (
              <p className="absolute left-1/2 top-0 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-secondary px-3 py-0.5 text-xs font-bold">
                <Star className="size-3.5 fill-current text-nav-profile" aria-hidden="true" />
                <span><span className="sr-only">Seviye </span><span aria-hidden="true">LV. </span>{progress.level}</span>
              </p>
            ) : null}
            <div className="grid grid-cols-3 gap-2 px-3 pb-2 pt-4">
              <Stat value={postCount} label="Gönderiler" />
              <Stat value={followers} label="Takipçiler" />
              <Stat value={following} label="Takip Edilen" />
            </div>
            {bestFriend ? (
              <Link
                to="/u/$username"
                params={{ username: bestFriend.username }}
                aria-label={`En iyi arkadaş: ${bestFriend.display_name || bestFriend.username}`}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-border px-4 py-2.5 text-left hover:bg-secondary/60"
              >
                <UserAvatar person={bestFriend} className="size-9 text-xs" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-primary">{isMe ? "En iyi arkadaşım" : "En iyi arkadaşı"}</span>
                  <span className="block truncate text-sm font-bold">{bestFriend.display_name || bestFriend.username}</span>
                </span>
                <Heart className="size-5 shrink-0 fill-current text-primary" aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          {isMe ? (
            <div className="mt-4 grid w-full grid-cols-2 gap-3">
              <Button asChild variant="secondary" className="h-12 min-w-0 rounded-xl text-base font-bold">
                <Link to="/magaza">
                  <SidebarIcon name="coin" className="size-6" />
                  <span className="truncate">Cüzdan · {wallet.data ? Math.max(0, wallet.data.balance).toLocaleString("tr-TR") : "—"}</span>
                </Link>
              </Button>
              <Button asChild className="h-12 min-w-0 rounded-xl bg-primary text-base font-bold">
                <Link to="/profil-duzenle"><Pencil /><span className="truncate">Profili Düzenle</span></Link>
              </Button>
            </div>
          ) : blocked ? (
            <div className="mt-4 w-full space-y-2">
              <p className="text-sm text-foreground/85">Bu oyuncuyu engelledin.</p>
              <Button variant="secondary" className="h-12 w-full rounded-xl text-base font-bold" disabled={block.isPending} onClick={() => block.mutate(false)}>
                <Ban />Engeli kaldır
              </Button>
            </div>
          ) : (
            <div className="mt-4 grid w-full grid-cols-[auto_minmax(0,1fr)_auto] gap-3">
              <GiftJetons compact recipient={profile} mutual={followedByMe && followsMe} />
              <FollowButton targetId={profile.id} following={followedByMe} size="default" className="h-12 rounded-xl text-base font-bold" />
              <Button asChild variant="secondary" size="icon" className="size-12 rounded-xl [&_svg]:size-6">
                <Link to="/mesajlar/$userId" params={{ userId: profile.id }} aria-label="Mesaj gönder"><MessageCircle /></Link>
              </Button>
            </div>
          )}
          {profile.profile_pet ? <div aria-label="Profil peti" className="mt-4"><ProfilePet id={profile.profile_pet} className="size-16" /></div> : null}
        </div>
      </section>

      {isMe ? null : <AdminActions profile={profile} />}

      <nav aria-label="Profil sekmeleri" className="flex gap-6 overflow-x-auto border-b border-border bg-card px-4">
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
        <div className="relative isolate overflow-hidden">
          {aboutUrl ? <img src={aboutUrl} alt="Hakkında arka planı" width={900} height={400} loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-60" /> : null}
          <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-background/50 via-background/30 to-background" />
        <div className="space-y-4 px-4 pb-8 pt-5">
          <section className="rounded-2xl border border-border bg-card/80 p-4 backdrop-blur-sm">
            <h2 className="text-base font-bold">Hakkında</h2>
            {profile.bio ? (
              <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{profile.bio}</p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">{isMe ? "Kendini tanıtan kısa bir yazı ekle." : "Bu oyuncu henüz kendini tanıtmadı."}</p>
            )}
          </section>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-foreground/80">
            {profile.platform ? (
              <span className="inline-flex items-center gap-1.5"><Monitor className="size-4" /> {profile.platform}</span>
            ) : null}
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" /> {joined} tarihinde katıldı</span>
          </div>

          {xp.data !== undefined ? (
            <section id="seviye" className="scroll-mt-20 rounded-2xl border border-border bg-card/80 p-4 backdrop-blur-sm">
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

          {rooms.data && rooms.data.length > 0 ? (
            <section aria-labelledby="profil-odalar" className="space-y-3">
              <h2 id="profil-odalar" className="flex items-center gap-2 text-base font-bold"><Gamepad2 className="size-5 text-primary" /> Çok oyunculu odaları</h2>
              {rooms.data.map((room) => <GameRoomCard key={room.id} room={room} />)}
            </section>
          ) : isMe ? (
            <Link to="/oyun-odalari" className="block rounded-xl border border-dashed border-border bg-card/80 px-4 py-3 text-sm text-muted-foreground backdrop-blur-sm hover:text-foreground">
              Minecraft, Among Us veya Roblox odanı aç; açık olduğu sürece profilinde görünür.
            </Link>
          ) : null}

          {profile.favorite_games.length > 0 ? (
            <section>
              <h2 className="flex items-center gap-2 text-base font-bold"><Gamepad2 className="size-5 text-primary" /> Oynadığı oyunlar</h2>
              <ul className="mt-3 space-y-2">
                {profile.favorite_games.map((g) => {
                  const account = gameAccounts.data?.find((a) => a.game === g);
                  return (
                    <li key={g} className="rounded-xl border border-border bg-card/80 px-4 py-3 backdrop-blur-sm">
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
        </div>
      )}
    </div>
  );
}
