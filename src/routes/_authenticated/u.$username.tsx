import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Ban, CalendarDays, Flame, Gamepad2, MessageCircle, Monitor, Pencil, Smartphone, Star, UserX } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { AdminActions } from "@/components/mc/admin-actions";
import { EmptyState, LoadError } from "@/components/mc/empty-state";
import { FeedSkeleton, ProfileSkeleton } from "@/components/mc/skeletons";
import { FollowButton } from "@/components/mc/follow-button";
import { GameRoomCard } from "@/components/mc/game-rooms";
import { GiftJetons } from "@/components/mc/gift-jetons";
import { UserBadges } from "@/components/mc/user-badges";
import { PostCard } from "@/components/mc/post-card";
import { ProfileAlbum, ProfileCommunities, ProfileGames, ProfileRelations, ProfileSocials, ProfileSupporters } from "@/components/mc/profile-about";
import { useBlockToggle } from "@/components/mc/profile-menu";
import { useMe } from "@/components/mc/use-me";
import { useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { LevelBar } from "@/components/mc/level-bar";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { Button } from "@/components/ui/button";
import { userGameRoomsQuery, postsQuery, profilePageQuery, profileRelationQuery, supportersQuery, walletQuery, xpQuery } from "@/lib/data";
import { listedGames } from "@/lib/games";
import { isOnline } from "@/lib/presence";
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

/** The bio as plain text on the About background; long ones open with "Daha fazlasını oku". */
function Bio({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 220 || text.split("\n").length > 5;
  return (
    <>
      <p className={cn("whitespace-pre-wrap break-words text-[15px] font-semibold leading-relaxed", long && !open && "line-clamp-5")}>{text}</p>
      {long ? <button type="button" className="text-sm font-bold" onClick={() => setOpen(!open)}>{open ? "Daha az göster" : "… Daha fazlasını oku"}</button> : null}
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-xl font-extrabold leading-tight tabular-nums">{value.toLocaleString("tr-TR")}</p>
      <p className="truncate text-xs font-semibold text-foreground/85">{label}</p>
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
  const supporters = useQuery({ ...supportersQuery(profileId ?? ""), enabled: Boolean(profileId) });
  const rooms = useQuery({ ...userGameRoomsQuery(profileId ?? ""), enabled: Boolean(profileId) });
  const coverUrl = useMediaUrl(page.data?.profile.cover_url);
  const aboutUrl = useMediaUrl(page.data?.profile.about_background_url);
  const wallet = useQuery({ ...walletQuery(me.id), enabled: profileId === me.id });
  const relation = useQuery({ ...profileRelationQuery(me.id, profileId ?? ""), enabled: Boolean(profileId) && profileId !== me.id });
  const block = useBlockToggle(profileId ?? "");
  const blocked = relation.data?.blocked ?? false;

  if (page.isPending) {
    return (
      <ProfileSkeleton />
    );
  }
  if (page.isError) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-4 pt-20">
        <LoadError onRetry={() => void page.refetch()} />
      </div>
    );
  }
  if (!page.data) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-4 pt-20">
        <EmptyState icon={UserX} title="Oyuncu bulunamadı" text={`@${username} adında bir oyuncu yok.`}>
          <Link to="/kesfet" search={{ q: "" }} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Oyuncuları keşfet
          </Link>
        </EmptyState>
      </div>
    );
  }

  const { profile, followers, following, posts: postCount, followedByMe, followsMe } = page.data;
  const isMe = profile.id === me.id;
  const joined = new Date(profile.created_at).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  const progress = xp.data === undefined ? null : levelProgress(xp.data);
  const canSeeActivity = isMe || (!profile.hide_activity && profile.activity_visibility !== "nobody" && (profile.activity_visibility !== "followers" || followedByMe));
  const online = isMe || (canSeeActivity && isOnline(profile.last_seen_at, Date.now()));
  const topSupporters = (supporters.data ?? []).slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-3xl pb-10">
      <section className="relative isolate overflow-hidden bg-secondary">
        {coverUrl ? <img src={coverUrl} alt="Profil arka planı" width={900} height={400} fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-background via-background/40 to-background/10" />
        <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 pb-5 pt-20 text-center">
          <UserAvatar person={profile} className="size-28 text-3xl" />
          <h1 className="mt-10 flex w-full flex-wrap items-center justify-center gap-1.5 text-2xl font-extrabold">
            <span className="min-w-0 break-words">{profile.username}</span>
            <UserBadges userId={profile.id} full />
            {isMe ? <Link to="/profil-duzenle" search={{ sekme: "fotograf" }} aria-label="Profili düzenle" className="grid size-7 place-items-center rounded-full hover:bg-background/40"><Pencil className="size-4" /></Link> : null}
          </h1>

          <div className="relative mt-8 w-full rounded-xl border border-border bg-background/80" data-testid="profile-stats">
            {progress ? (
              <p className="absolute left-1/2 top-0 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-secondary px-3 py-0.5 text-sm font-bold">
                <Star className="size-4 fill-current text-nav-profile" aria-hidden="true" />
                <span><span className="sr-only">Seviye </span><span aria-hidden="true">LV. </span>{progress.level}</span>
              </p>
            ) : null}
            <div className="grid grid-cols-4 gap-1 px-2 pb-3 pt-5">
              <Stat value={postCount} label="Gönderiler" />
              <Stat value={followers} label="Takipçiler" />
              <Stat value={following} label="Takip Edilen" />
              <a href="#destekciler" className="min-w-0 text-center" aria-label={`Destekleyiciler: ${supporters.data?.length ?? 0}`}>
                <span className="flex h-7 items-center justify-center">
                  {topSupporters.length > 0 ? topSupporters.map((s, i) => <UserAvatar key={s.id} person={{ ...s, avatar_frame: null }} className={cn("size-6 text-[10px] ring-1", i > 0 && "-ml-2")} />) : <span className="text-xl font-extrabold leading-tight">0</span>}
                </span>
                <span className="block truncate text-xs font-semibold text-foreground/85">Destekleyiciler</span>
              </a>
            </div>
            {canSeeActivity ? (
              <p className="flex items-center gap-2.5 border-t border-border px-4 py-2.5 text-left text-sm font-bold">
                <span aria-hidden="true" className={cn("size-3 rounded-full", online ? "bg-success" : "bg-muted-foreground/60")} />
                {online ? "Çevrim İçi" : "Çevrim Dışı"}
              </p>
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
                <Link to="/profil-duzenle" search={{ sekme: "fotograf" }}><Pencil /><span className="truncate">Profili Düzenle</span></Link>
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
            <FeedSkeleton />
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
        <div className="space-y-7 px-4 pb-8 pt-6">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-foreground/70">Bilgi</h2>
            {profile.bio ? <Bio text={profile.bio} /> : <p className="text-sm text-muted-foreground">{isMe ? "Kendini tanıtan kısa bir yazı ekle." : "Bu oyuncu henüz kendini tanıtmadı."}</p>}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-sm text-foreground/80">
              {profile.platform ? <span className="inline-flex items-center gap-1.5"><Monitor className="size-4" /> {profile.platform}</span> : null}
              {profile.devices.length > 0 ? <span className="inline-flex items-center gap-1.5"><Smartphone className="size-4" /> {profile.devices.join(", ")}</span> : null}
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" /> {joined} tarihinde katıldı</span>
            </div>
          </section>

          <ProfileAlbum profileId={profile.id} isMe={isMe} />
          <ProfileSupporters profileId={profile.id} isMe={isMe} />
          <ProfileRelations profileId={profile.id} isMe={isMe} />
          <ProfileCommunities profileId={profile.id} isMe={isMe} />
          <ProfileSocials links={profile.social_links} isMe={isMe} />
          {isMe || !profile.hide_profile_game ? <ProfileGames profileId={profile.id} games={profile.favorite_games} isMe={isMe} /> : null}

          {xp.data !== undefined ? (
            <section id="seviye" className="scroll-mt-20 rounded-2xl border border-border bg-card/90 p-4">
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
          ) : null}

        </div>
        </div>
      )}
    </div>
  );
}
