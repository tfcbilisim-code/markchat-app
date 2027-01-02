import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Download, Earth, Heart, Loader2, Newspaper, Play, Plus, Users } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import winterNight from "@/assets/winter/kis-gecesi.jpg";
import { STICKER_PACKS } from "@/lib/sticker-packs";
import {
  communitiesQuery,
  communityStatsQuery,
  fileDownloadUrl,
  followingIdsQuery,
  gameRoomsQuery,
  onlinePlayersQuery,
  postsQuery,
  setLike,
  videoPostsQuery,
  type GameRoomView,
  type OnlinePlayer,
  type PostView,
} from "@/lib/data";
import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { decorationById } from "@/lib/decorations";
import { frameById } from "@/lib/frames";
import { ROOM_COPY, type RoomGame } from "@/lib/game-rooms";
import { isGuestMode } from "@/lib/guest-access";
import { mcExtension } from "@/lib/mc-files";
import { isOnline } from "@/lib/presence";
import { chatBubbleById, shopBadgeById } from "@/lib/shop-items";
import { cn } from "@/lib/utils";

import { TileStripSkeleton } from "./skeletons";
import { Snowfall } from "./snowfall";
import { CreeperLogo } from "./creeper-logo";
import { GameTile, gameLogoUrl, RoomStats } from "./game-rooms";
import { SidebarIcon } from "./sidebar-icon";
import { useMe } from "./use-me";
import { FrameShine, MediaImage, useMediaUrl, UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";

/** A horizontal strip that runs edge to edge on phones. */
const STRIP = "-mx-4 flex gap-3 overflow-x-auto px-4 pb-3 pt-1 lg:mx-0 lg:px-0";
/** Two rows of cards scrolling sideways together. */
const STRIP_2 = "-mx-4 grid grid-flow-col grid-rows-2 auto-cols-[78%] gap-3 overflow-x-auto px-4 pb-3 pt-1 sm:auto-cols-[44%] lg:mx-0 lg:px-0";
const NOTE = "rounded-xl bg-card px-4 py-3 text-xs text-muted-foreground";

/** A steady dot with a halo behind it that pulses outward. */
function LiveDot({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className="relative flex size-4 shrink-0">
      <span className={cn("live-halo absolute inset-0 rounded-full", className)} />
      <span className={cn("relative size-4 rounded-full", className)} />
    </span>
  );
}

function SectionHead({ id, icon, title, more }: { id: string; icon: ReactNode; title: string; more?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {icon}
      <h2 id={id} className="truncate text-base font-extrabold">{title}</h2>
      {more}
    </div>
  );
}

/** The winter banner: one decoration, frame, badge, message bubble and the winter sticker pack, each opening its market tab; the row scrolls sideways. */
function NewYearBanner() {
  const decoration = decorationById(28);
  const frame = frameById(33);
  const badge = shopBadgeById(5);
  const bubble = chatBubbleById(5);
  const winterSticker = STICKER_PACKS.find((p) => p.id === "kis")?.stickers[0];
  const tiles = [
    { bolum: "dekorasyonlar", url: decoration?.url, label: "Kış Profil Dekorasyonu" },
    { bolum: "cerceveler", url: frame?.url, label: "Kış Profil Çerçevesi" },
    { bolum: "rozetler", url: badge?.url, label: "Kış Rozeti" },
    { bolum: "balonlar", url: bubble?.url, label: "Kış Mesaj Balonu", wide: true },
    { bolum: "stickerlar", url: winterSticker?.url, label: "Kış Sticker Paketi" },
  ];
  return (
    <section aria-labelledby="yeni-yil-baslik" className="relative isolate -mx-4 px-3 py-2.5 lg:mx-0">
      {/* Soft orange glow that fades out on every side; it starts at the section top so it never reaches the header. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -bottom-24 -z-10 bg-[radial-gradient(ellipse_90%_60%_at_50%_40%,rgb(255_96_40/0.3),rgb(255_96_40/0.12)_55%,transparent_80%)] [mask-image:linear-gradient(to_bottom,transparent,black_2.5rem)]" />
      <div className="relative isolate overflow-hidden rounded-3xl border-2 border-white/30 p-3">
        <img src={winterNight} alt="" width={1280} height={560} fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover" />
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-black/35" />
        <h2 id="yeni-yil-baslik" className="px-1 text-sm font-extrabold leading-tight text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">Mark Chat’te Kış Süslemeleri</h2>
        <div className="-mx-3 mt-3 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tiles.map((tile) => (
            <Link key={tile.bolum} to="/magaza" search={{ bolum: tile.bolum }} className="flex w-[30%] min-w-24 shrink-0 snap-start flex-col items-center gap-2 rounded-2xl border-2 border-white/30 bg-black/30 px-1.5 py-3 text-center text-xs font-bold leading-tight text-white backdrop-blur-[2px] [text-shadow:0_1px_3px_rgb(0_0_0/0.8)] hover:border-primary">
              {tile.url ? <FrameShine url={tile.url} className={cn("relative h-16", tile.wide ? "w-full" : "w-16")} /> : <span className="size-16" />}
              {tile.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function FriendTile({ person, room }: { person: OnlinePlayer; room: GameRoomView | undefined }) {
  const cover = useMediaUrl(person.cover_url);
  const body = (
    <span className="relative isolate flex h-full flex-col items-center justify-end overflow-hidden rounded-2xl bg-card px-1.5 pb-2.5 shadow-tile">
      {cover ? <img src={cover} alt="" loading="lazy" className="absolute inset-x-0 top-0 -z-10 h-16 w-full object-cover" /> : <span aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-16 bg-secondary" />}
      <UserAvatar person={person} className="size-14 text-xs" />
      <span className="mt-1.5 flex w-full items-center justify-center gap-1 text-sm font-bold"><span className="truncate" translate="no">{person.username}</span><UserBadges userId={person.id} /></span>
      {room ? <span className="text-[11px] text-muted-foreground">Canlı Oda</span> : null}
    </span>
  );
  const dot = <span aria-hidden="true" className={cn("absolute right-2 top-2 size-3.5 rounded-full border-2 border-card", room ? "bg-destructive" : "bg-online")} />;
  return room ? (
    <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} aria-label={`${person.username}, canlı oda: ${room.title}`} className="relative block h-36 w-28 shrink-0">{body}{dot}</Link>
  ) : (
    <Link to="/u/$username" params={{ username: person.username }} search={{}} aria-label={`${person.username} profili, çevrim içi`} className="relative block h-36 w-28 shrink-0">{body}{dot}</Link>
  );
}

/** Followed players who are in the app right now; a friend hosting a room opens that room. */
function OnlineFriends() {
  const me = useMe();
  const guest = isGuestMode();
  const online = useQuery({ ...onlinePlayersQuery(me.id), enabled: !guest });
  const following = useQuery({ ...followingIdsQuery(me.id), enabled: !guest });
  const rooms = useQuery({ ...gameRoomsQuery, enabled: !guest });
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), [online.dataUpdatedAt]);
  const followed = new Set(following.data ?? []);
  const friends = (online.data ?? []).filter((p) => followed.has(p.id) && now !== null && isOnline(p.last_seen_at, now));
  const hostRoom = (id: string) => rooms.data?.find((r) => r.host_id === id);
  const loading = guest || online.isPending || following.isPending;
  return (
    <section aria-labelledby="cevrimici-baslik" className="space-y-2">
      <SectionHead id="cevrimici-baslik" icon={<LiveDot className="bg-online" />} title="Çevrimiçi Arkadaşlarım" />
      <div className={STRIP}>
        <Link to="/oyun-odalari" aria-label="Oyun odası aç" className="flex h-36 w-28 shrink-0 flex-col items-center justify-center gap-3 rounded-2xl bg-card text-[11px] font-bold text-muted-foreground shadow-tile hover:text-primary">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground"><Plus className="size-7" aria-hidden="true" /></span>
          Oyun Odası Aç
        </Link>
        {loading ? <TileStripSkeleton tiles={3} /> : friends.map((p) => <FriendTile key={p.id} person={p} room={hostRoom(p.id)} />)}
        {!loading && friends.length === 0 ? <p className="self-center text-xs text-muted-foreground">Takip ettiğin oyunculardan şu an çevrim içi olan yok.</p> : null}
      </div>
    </section>
  );
}

function HomePostCard({ post }: { post: PostView }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const like = useMutation({
    mutationFn: (next: boolean) => setLike(post.id, me.id, next),
    onError: () => toast.error("Beğeni kaydedilemedi"),
    onSettled: () => Promise.all([queryClient.invalidateQueries({ queryKey: ["posts"] }), invalidateActivityRewards(queryClient)]),
  });
  const liked = like.isPending ? (like.variables ?? post.likedByMe) : post.likedByMe;
  const logo = post.game ? gameLogoUrl(post.game) : null;
  const caption = post.title || post.content || "Gönderi";
  return (
    <article className="flex w-[70%] max-w-72 shrink-0 flex-col overflow-hidden rounded-lg bg-card shadow-tile">
      <Link to="/u/$username" params={{ username: post.author.username }} search={{}} className="flex min-w-0 items-center gap-2 px-2 py-2">
        <UserAvatar person={post.author} className="size-9 shrink-0 text-[11px]" />
        <span className="truncate text-sm font-bold" translate="no">{post.author.username}</span>
        <UserBadges userId={post.author.id} />
      </Link>
      <Link to="/gonderi/$postId" params={{ postId: post.id }} aria-label={`${post.author.username} gönderisini aç`} className="block">
        {post.imagePath ? <MediaImage path={post.imagePath} alt="" className="aspect-[4/3] w-full object-cover" /> : <span className="line-clamp-5 block aspect-[4/3] bg-secondary p-3 text-xs" translate="no">{post.content}</span>}
        <span className="block truncate px-2.5 pt-2 text-sm" translate="no">{caption}</span>
      </Link>
      <div className="flex min-h-10 items-center gap-2 px-2.5 pb-2">
        {post.game ? (
          <Link to="/akis" search={{ tab: "gonderiler", game: post.game }} className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-primary">
            {logo ? <img src={logo} alt="" className="size-6 shrink-0 rounded-md" /> : null}
            <span className="truncate">{post.game}</span>
          </Link>
        ) : null}
        <button type="button" aria-label={liked ? "Beğeniyi geri al" : "Beğen"} aria-pressed={liked} onClick={() => like.mutate(!liked)} className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
          <Heart className={cn("size-7", liked ? "fill-primary text-primary" : "fill-foreground text-foreground")} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

/** Newest posts (no videos or Minecraft files) as a sideways strip; "Daha Fazla" opens the full feed. */
function HomePosts() {
  const me = useMe();
  const guest = isGuestMode();
  const posts = useQuery({ ...postsQuery(me.id, { scope: "all", game: "" }), enabled: !guest });
  const list = (posts.data ?? []).filter((p) => !p.videoPath && !p.file).slice(0, 12);
  return (
    <section aria-labelledby="gonderiler-baslik" className="space-y-3">
      <SectionHead
        id="gonderiler-baslik"
        icon={<Newspaper className="size-7 shrink-0" aria-hidden="true" />}
        title="Gönderiler"
        more={<Link to="/akis" search={{ tab: "gonderiler", game: "" }} className="shrink-0 rounded-md bg-primary px-1.5 py-0.5 text-sm font-bold text-primary-foreground">Daha Fazla</Link>}
      />
      {guest || posts.isPending ? (
        <div className={STRIP}><TileStripSkeleton tiles={3} /></div>
      ) : posts.isError ? (
        <p className={NOTE}>Gönderiler yüklenemedi.</p>
      ) : list.length === 0 ? (
        <p className={NOTE}>Henüz gönderi yok. Alttaki + düğmesiyle ilk gönderiyi sen paylaş.</p>
      ) : (
        <div className={STRIP}>{list.map((post) => <HomePostCard key={post.id} post={post} />)}</div>
      )}
    </section>
  );
}

/** "Keşfette İzle": feed videos as tall covers; tapping one opens the swipe viewer at that video. */
function HomeVideos() {
  const me = useMe();
  const guest = isGuestMode();
  const videos = useQuery({ ...videoPostsQuery(me.id), enabled: !guest });
  return (
    <section aria-labelledby="kesfette-izle" className="space-y-3" data-testid="home-videos">
      <SectionHead id="kesfette-izle" icon={<Play className="size-7 shrink-0 fill-foreground" aria-hidden="true" />} title="Keşfette İzle" />
      {guest || videos.isPending ? (
        <div className={STRIP}><TileStripSkeleton tiles={4} /></div>
      ) : videos.isError ? (
        <p className={NOTE}>Videolar yüklenemedi.</p>
      ) : videos.data.length === 0 ? (
        <p className={NOTE}>Henüz akış videosu yok. Alttaki + düğmesiyle ilk videoyu sen paylaş.</p>
      ) : (
        <div className={STRIP}>
          {videos.data.slice(0, 12).map((post) => (
            <Link key={post.id} to="/videolar" search={{ v: post.id }} aria-label={`${post.author.username} videosunu izle`} data-testid="home-video" className="block w-[28%] min-w-24 max-w-36 shrink-0">
              <span className="relative block aspect-[2/3] overflow-hidden rounded-md bg-card shadow-tile">
                {post.imagePath ? <MediaImage path={post.imagePath} alt="" className="size-full object-cover" /> : <Play className="absolute inset-0 m-auto size-8 text-muted-foreground" aria-hidden="true" />}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

/** One open game room as a home card: its poster (or blurred game art), the game tile, the host, the title and its popularity. */
export function RoomTile({ room }: { room: GameRoomView }) {
  const game = room.game as RoomGame;
  const host = room.profiles;
  const poster = useMediaUrl(room.poster_path);
  return (
    <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} data-testid="world-tile" aria-label={`${room.title}, ${ROOM_COPY[game].label} odası`} className="relative block min-w-0">
      <span className="block overflow-hidden rounded-lg bg-card shadow-tile">
        <span className="relative isolate block h-24 overflow-hidden">
          {poster ? <img src={poster} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover" /> : <GameTile game={game} className="absolute inset-0 -z-20 aspect-auto h-full w-full scale-150 object-cover blur-md" />}
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-background/45" />
          <GameTile game={game} className="absolute right-2 top-2 w-10" />
          {host ? (
            <span className="absolute inset-x-2 bottom-1.5 flex min-w-0 items-center gap-2">
              <UserAvatar person={host} className="size-10 shrink-0 text-[11px]" />
              <span className="truncate text-xs font-bold" translate="no">{host.username}</span>
              <UserBadges userId={host.id} />
            </span>
          ) : null}
        </span>
        <span className="block px-2.5 py-2">
          <span className="block truncate text-xs font-extrabold" translate="no">{room.title}</span>
          <RoomStats room={room} className="mt-1 text-muted-foreground" />
        </span>
      </span>
      <span aria-hidden="true" className="absolute -right-1 -top-1 size-3 rounded-full bg-destructive" />
    </Link>
  );
}

/** Open game rooms, two rows scrolling sideways. */
function Rooms() {
  const guest = isGuestMode();
  const rooms = useQuery({ ...gameRoomsQuery, enabled: !guest });
  return (
    <section aria-labelledby="odalar-baslik" className="space-y-3" data-testid="live-rooms">
      <SectionHead id="odalar-baslik" icon={<LiveDot className="bg-destructive" />} title="Oyun Odaları" />
      {guest || rooms.isPending ? (
        <div className={STRIP}><TileStripSkeleton tiles={3} /></div>
      ) : rooms.isError ? (
        <p className={NOTE}>Oyun odaları yüklenemedi.</p>
      ) : rooms.data.length === 0 ? (
        <p className={cn(NOTE, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3")}>
          <span>Şu an açık oyun odası yok.</span>
          <Link to="/oyun-odalari" className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground">Oda aç</Link>
        </p>
      ) : (
        <div className={rooms.data.length > 2 ? STRIP_2 : "grid grid-cols-2 gap-3"}>{rooms.data.slice(0, 12).map((room) => <RoomTile key={room.id} room={room} />)}</div>
      )}
    </section>
  );
}

const GREEN_BTN = "rounded-md bg-[#3fbf3f] px-2 py-0.5 text-sm font-extrabold text-white shadow";

/** A shared Minecraft world or add-on: the author, its picture, MOD or HARİTA, a download button and its caption. */
function McFileCard({ post }: { post: PostView }) {
  const file = post.file!;
  const ext = mcExtension(file.name);
  const tag = ext === "mcworld" || ext === "mctemplate" ? "HARİTA" : "MOD";
  const download = useMutation({
    mutationFn: () => fileDownloadUrl(file.path, file.name),
    onSuccess: (url) => { window.location.assign(url); },
    onError: (e) => toast.error(e.message || "Dosya indirilemedi"),
  });
  return (
    <article className="w-[62%] max-w-64 shrink-0 overflow-hidden rounded-lg bg-card shadow-tile">
      <Link to="/u/$username" params={{ username: post.author.username }} search={{}} className="flex min-w-0 items-center gap-2 px-2 py-1.5">
        <UserAvatar person={post.author} className="size-8 shrink-0 text-[9px]" />
        <span className="truncate text-xs font-bold" translate="no">{post.author.username}</span>
        <UserBadges userId={post.author.id} />
      </Link>
      <div className="relative isolate aspect-[4/3.3]">
        <Link to="/gonderi/$postId" params={{ postId: post.id }} aria-label={`${file.name} paylaşımını aç`} className="absolute inset-0 -z-10">
          {post.imagePath ? <MediaImage path={post.imagePath} alt="" className="size-full object-cover" /> : <span className="flex size-full items-center justify-center bg-secondary"><SidebarIcon name="menu-minecraft" className="size-16" /></span>}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#1d4a12] to-transparent" />
          <span className="absolute inset-x-2 bottom-2 line-clamp-2 text-xs font-bold text-white" translate="no">{post.title || post.content || file.name}</span>
        </Link>
        <span className="pointer-events-none absolute left-1.5 top-1.5 text-sm font-extrabold text-[#5ee05e] [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">{tag}</span>
        <button type="button" disabled={download.isPending} onClick={() => download.mutate()} aria-label={`${file.name} indir`} className={cn(GREEN_BTN, "absolute right-1.5 top-1.5 inline-flex items-center gap-1")}>
          {download.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4 sm:hidden" aria-hidden="true" />}İndir
        </button>
      </div>
    </article>
  );
}

function WorldRow({ room }: { room: GameRoomView }) {
  const host = room.profiles?.username;
  return (
    <Link to="/oda/$roomId" params={{ roomId: room.id }} search={{ sekme: "sohbet" }} aria-label={`${room.title} dünyasında oyna`} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-white/10 bg-[#2f7a1f]/80 px-2 py-2.5 shadow-tile">
      <GameTile game="minecraft" className="w-9" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-white" translate="no">{host ? `${host} • ` : ""}{room.title}</span>
        <span className="block truncate text-[11px] text-white/60" translate="no">{room.target || "Minecraft"}</span>
      </span>
      <span className={GREEN_BTN}>Oyna</span>
    </Link>
  );
}

/** The green Minecraft band: shared mods/maps, then open multiplayer worlds. */
function MinecraftSection() {
  const me = useMe();
  const guest = isGuestMode();
  const files = useQuery({ ...postsQuery(me.id, { scope: "all", game: "", filesOnly: true }), enabled: !guest });
  const rooms = useQuery({ ...gameRoomsQuery, enabled: !guest });
  const worlds = (rooms.data ?? []).filter((r) => r.game === "minecraft").slice(0, 12);
  return (
    <div className="-mx-4 space-y-4 bg-linear-to-r from-[#1f4d14]/70 via-[#1a3d12]/60 to-transparent px-4 py-4 lg:mx-0 lg:rounded-2xl">
      <section aria-labelledby="minecraft-baslik" className="space-y-3">
        <SectionHead
          id="minecraft-baslik"
          icon={<CreeperLogo className="size-9 shrink-0" />}
          title="Minecraft"
          more={<Link to="/akis" search={{ tab: "minecraft", game: "" }} className="ml-auto shrink-0 text-xs font-bold text-white/70 hover:text-white">Tümü</Link>}
        />
        {guest || files.isPending ? (
          <div className={STRIP}><TileStripSkeleton tiles={3} /></div>
        ) : files.isError ? (
          <p className={NOTE}>Minecraft paylaşımları yüklenemedi.</p>
        ) : files.data.length === 0 ? (
          <p className={NOTE}>Henüz mod ya da harita paylaşılmadı. Alttaki + düğmesiyle ilkini sen paylaş.</p>
        ) : (
          <div className={STRIP}>{files.data.slice(0, 12).map((post) => <McFileCard key={post.id} post={post} />)}</div>
        )}
      </section>
      <section aria-labelledby="dunya-baslik" className="space-y-3">
        <SectionHead id="dunya-baslik" icon={<Earth className="size-9 shrink-0 text-[#4cd64c]" aria-hidden="true" />} title="Çoklu Oyunculu Dünya" />
        {guest || rooms.isPending ? (
          <div className={STRIP}><TileStripSkeleton tiles={2} /></div>
        ) : rooms.isError ? (
          <p className={NOTE}>Dünyalar yüklenemedi.</p>
        ) : worlds.length === 0 ? (
          <p className={cn(NOTE, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3")}>
            <span>Şu an açık Minecraft dünyası yok.</span>
            <Link to="/oyun-odalari" className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground">Dünya aç</Link>
          </p>
        ) : (
          <div className={worlds.length > 2 ? STRIP_2 : "grid gap-3 sm:grid-cols-2"}>{worlds.map((room) => <WorldRow key={room.id} room={room} />)}</div>
        )}
      </section>
    </div>
  );
}

function CommunityCard({ community }: { community: { id: string; name: string; banner_path: string | null; logo_path: string | null } }) {
  const stats = useQuery(communityStatsQuery(community.id));
  return (
    <Link to="/topluluklar/$communityId" params={{ communityId: community.id }} className="block w-[46%] max-w-56 shrink-0 overflow-hidden rounded-lg bg-card text-center shadow-tile">
      <span className="relative block h-14">
        {community.banner_path ? <MediaImage path={community.banner_path} alt="" className="size-full object-cover" /> : <span className="block size-full bg-linear-to-r from-primary to-[#f59a4a]" />}
      </span>
      <span className="-mt-8 flex justify-center">
        {community.logo_path ? <MediaImage path={community.logo_path} alt="" className="size-14 rounded-full border-2 border-card object-cover" /> : <span className="flex size-14 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground"><Users className="size-7" aria-hidden="true" /></span>}
      </span>
      <span className="block truncate px-2 pt-1 text-sm font-bold" translate="no">{community.name}</span>
      <span className="block pb-2.5 text-xs text-muted-foreground">{stats.data ? `${stats.data.members.toLocaleString("tr-TR")} Üye` : "\u00a0"}</span>
    </Link>
  );
}

/** Public communities the player has not joined yet. */
function SuggestedCommunities() {
  const me = useMe();
  const guest = isGuestMode();
  const communities = useQuery({ ...communitiesQuery(me.id, ""), enabled: !guest });
  const list = (communities.data ?? []).filter((c) => c.kind === "community" && !c.joined).slice(0, 10);
  return (
    <section aria-labelledby="topluluk-baslik" className="space-y-3">
      <SectionHead
        id="topluluk-baslik"
        icon={<Users className="size-8 shrink-0" aria-hidden="true" />}
        title="Önerilen Topluluklar"
        more={<Link to="/topluluk" className="ml-auto shrink-0 text-xs font-bold text-muted-foreground hover:text-primary">Tümü</Link>}
      />
      {guest || communities.isPending ? (
        <div className={STRIP}><TileStripSkeleton tiles={2} /></div>
      ) : communities.isError ? (
        <p className={NOTE}>Topluluklar yüklenemedi.</p>
      ) : list.length === 0 ? (
        <p className={cn(NOTE, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3")}>
          <span>Önerilecek yeni topluluk yok.</span>
          <Link to="/topluluk" className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground">Topluluklar</Link>
        </p>
      ) : (
        <div className={STRIP}>{list.map((c) => <CommunityCard key={c.id} community={c} />)}</div>
      )}
    </section>
  );
}

/** The home screen, in the owner's reference order. */
export function HomeTop() {
  return (
    <div className="space-y-6 pb-4">
      <Snowfall />
      <NewYearBanner />
      <OnlineFriends />
      <HomePosts />
      <HomeVideos />
      <Rooms />
      <MinecraftSection />
      <SuggestedCommunities />
    </div>
  );
}
