import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { ArrowLeft, Check, ImagePlus, Loader2, Lock, LogOut, MoreHorizontal, Send, Settings, Share2, SlidersHorizontal, Smile, Trash2, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { BubbleBox } from "@/components/mc/chat-bubble";
import { CommunityManage } from "@/components/mc/community-manage";
import { GroupView } from "@/components/mc/group";
import { RoomTile } from "@/components/mc/home-top";
import { MessageReactions } from "@/components/mc/message-reactions";
import { PostCard } from "@/components/mc/post-card";
import { useMe } from "@/components/mc/use-me";
import { MediaImage, useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { UserBadges } from "@/components/mc/user-badges";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { canWriteChannel, CHANNEL_BACKGROUNDS, communityPerms, communityTab, COMMUNITY_TABS, roleColorClass, type CommunityTab } from "@/lib/communities";
import {
  channelsQuery,
  communitiesQuery,
  communityMembersQuery,
  communityMessagesQuery,
  communityQuery,
  communityRolesQuery,
  communityStatsQuery,
  createPost,
  deleteCommunityMessage,
  gameRoomsQuery,
  joinCommunity,
  postsQuery,
  profileByIdQuery,
  sendCommunityMessage,
  stickersQuery,
  updateChannel,
  uploadImage,
  type Channel,
  type CommunityRole,
} from "@/lib/data";
import { clockTime } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ sekme: fallback(z.string(), "").default(""), yonet: fallback(z.string(), "").default("") });

export const Route = createFileRoute("/_authenticated/topluluklar/$communityId")({
  validateSearch: zodValidator(searchSchema),
  head: () => pageHead("Topluluk", "Topluluğun gönderilerini gör, sohbetine katıl ve üyeleriyle tanış."),
  component: CommunityPage,
});

const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "İşlem tamamlanamadı");
const ROUND = "flex size-10 items-center justify-center rounded-full bg-black/55 text-white";

/** Lock, writer roles and background of the community chat; shown to chat managers. */
function ChatSettings({ channel, roles }: { channel: Channel; roles: CommunityRole[] }) {
  const me = useMe();
  const client = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const refresh = () => client.invalidateQueries({ queryKey: ["community-channels", channel.community_id] });
  const change = useMutation({ mutationFn: (patch: Parameters<typeof updateChannel>[1]) => updateChannel(channel.id, patch), onSuccess: refresh, onError: fail });
  const photo = useMutation({
    mutationFn: async (file: File) => updateChannel(channel.id, { background: "plain", background_path: await uploadImage(me.id, file) }),
    onSuccess: refresh,
    onError: fail,
  });
  const busy = change.isPending || photo.isPending;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <Label htmlFor="chat-lock">Sohbeti kilitle</Label>
          <p className="text-xs text-muted-foreground">Kilitliyken yalnızca yöneticiler ve seçtiğin roller yazabilir; herkes okumaya devam eder.</p>
        </div>
        <Switch id="chat-lock" checked={channel.locked} disabled={busy} onCheckedChange={(locked) => change.mutate({ locked })} />
      </div>
      {channel.locked ? (
        <div className="space-y-2" role="group" aria-label="Yazabilen roller">
          <p className="text-sm font-medium">Yazabilen roller</p>
          {roles.length === 0 ? (
            <p className="text-xs text-muted-foreground">Henüz rol yok; rolleri “Yönet” bölümünden ekleyebilirsin.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {roles.map((role) => {
                const on = channel.write_role_ids.includes(role.id);
                return (
                  <button key={role.id} type="button" aria-pressed={on} disabled={busy} onClick={() => change.mutate({ write_role_ids: on ? channel.write_role_ids.filter((id) => id !== role.id) : [...channel.write_role_ids, role.id] })} className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", on ? cn("border-current bg-secondary", roleColorClass(role.color)) : "border-border text-muted-foreground")}>
                    {role.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
      <div className="space-y-2" role="group" aria-label="Sohbet arka planı">
        <p className="text-sm font-medium">Sohbet arka planı</p>
        <div className="flex flex-wrap gap-2">
          {CHANNEL_BACKGROUNDS.map((b) => (
            <Button key={b.id} variant={channel.background === b.id && !channel.background_path ? "secondary" : "ghost"} size="sm" aria-pressed={channel.background === b.id && !channel.background_path} disabled={busy} onClick={() => change.mutate({ background: b.id, background_path: null })}>{b.label}</Button>
          ))}
          <Button variant={channel.background_path ? "secondary" : "ghost"} size="sm" disabled={busy} onClick={() => fileInput.current?.click()}><ImagePlus />Fotoğraf</Button>
          <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="Sohbet arka plan fotoğrafı" onChange={(e) => { const file = e.target.files?.[0]; if (file) photo.mutate(file); e.target.value = ""; }} />
        </div>
      </div>
    </div>
  );
}

/** Gönderiler, Canlı, Sohbet, Üyeler; the open tab is URL state. */
function TabBar({ id, tab, liveCount }: { id: string; tab: CommunityTab; liveCount: number }) {
  return (
    <nav role="tablist" aria-label="Topluluk bölümleri" className="grid shrink-0 grid-cols-4 border-b border-border">
      {COMMUNITY_TABS.map((t) => (
        <Link key={t.id} to="/topluluklar/$communityId" params={{ communityId: id }} search={{ sekme: t.id, yonet: "" }} replace role="tab" aria-selected={t.id === tab}
          className={cn("truncate border-b-2 px-1 py-3 text-center text-sm font-bold", t.id === tab ? "border-primary text-foreground" : "border-transparent text-muted-foreground")}>
          {t.label}{t.id === "canli" && liveCount > 0 ? ` · ${liveCount}` : ""}
        </Link>
      ))}
    </nav>
  );
}

function CommunityPage() {
  const me = useMe();
  const router = useRouter();
  const { communityId: id } = Route.useParams();
  const { sekme, yonet } = Route.useSearch();
  const tab = communityTab(sekme);
  const client = useQueryClient();
  const { data: room, isPending, isError } = useQuery(communityQuery(id));
  const memberships = useQuery(communitiesQuery(me.id, ""));
  const joined = Boolean(memberships.data?.some((r) => r.id === id && r.joined));
  const stats = useQuery(communityStatsQuery(id));
  const channels = useQuery({ ...channelsQuery(id), enabled: joined });
  const roleData = useQuery({ ...communityRolesQuery(id), enabled: joined });
  const members = useQuery({ ...communityMembersQuery(id), enabled: joined });
  const rooms = useQuery({ ...gameRoomsQuery, enabled: joined });
  const founder = useQuery({ ...profileByIdQuery(room?.owner_id ?? ""), enabled: Boolean(room) });
  const [chatSettings, setChatSettings] = useState(false);

  const membership = useMutation({
    mutationFn: () => joinCommunity(me.id, id, !joined),
    onSuccess: () => Promise.all(["communities", "community-channels", "community-roles", "community-members", "community-stats", "my-rooms", "posts"].map((key) => client.invalidateQueries({ queryKey: [key] }))),
    onError: fail,
  });

  if (isPending) return <p className="p-6 text-center text-muted-foreground">Yükleniyor…</p>;
  if (isError || !room) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-6 text-center">
        <p className="text-muted-foreground">Topluluk bulunamadı.</p>
        <Button asChild variant="secondary"><Link to="/topluluk">Topluluklara dön</Link></Button>
      </div>
    );
  }

  const owner = room.owner_id === me.id;
  const roles = roleData.data?.roles ?? [];
  const assignments = roleData.data?.assignments ?? [];
  const myRoleIds = assignments.filter((a) => a.user_id === me.id).map((a) => a.role_id);
  const perms = communityPerms(owner, roles.filter((r) => myRoleIds.includes(r.id)));
  const canManage = joined && (perms.community || perms.stickers);
  const managing = canManage && yonet === "1";
  // Channels are no longer shown: the community has one chat, written into its first channel.
  const channel = channels.data?.[0];
  const memberIds = new Set((members.data ?? []).map((m) => m.id));
  const liveRooms = (rooms.data ?? []).filter((r) => memberIds.has(r.host_id));
  const memberCount = stats.data?.members ?? 0;
  const rolesOf = (userId: string) => roles.filter((r) => assignments.some((a) => a.user_id === userId && a.role_id === r.id));

  async function share() {
    const url = `${window.location.origin}/topluluklar/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: room?.name ?? "MarkChat", url });
      else { await navigator.clipboard.writeText(url); toast.success("Topluluk bağlantısı kopyalandı"); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Bağlantı paylaşılamadı");
    }
  }
  const leave = () => { if (window.confirm(`${room.name} topluluğundan ayrılmak istiyor musun?`)) membership.mutate(); };

  const menu = (triggerClass: string) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><button type="button" aria-label="Topluluk seçenekleri" className={triggerClass}><MoreHorizontal className="size-6" /></button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canManage ? <DropdownMenuItem asChild><Link to="/topluluklar/$communityId" params={{ communityId: id }} search={{ sekme: tab, yonet: "1" }}><Settings />Topluluğu yönet</Link></DropdownMenuItem> : null}
        {joined && perms.channels && channel ? <DropdownMenuItem onSelect={() => setChatSettings(true)}><SlidersHorizontal />Sohbet ayarları</DropdownMenuItem> : null}
        <DropdownMenuItem onSelect={() => void share()}><Share2 />Paylaş</DropdownMenuItem>
        {joined && !owner ? <DropdownMenuItem onSelect={leave}><LogOut />Topluluktan ayrıl</DropdownMenuItem> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const settingsDialog = channel ? (
    <Dialog open={chatSettings} onOpenChange={setChatSettings}>
      <DialogContent>
        <DialogHeader><DialogTitle>Sohbet ayarları</DialogTitle><DialogDescription>Kimlerin yazabileceğini ve sohbetin arka planını belirle.</DialogDescription></DialogHeader>
        <ChatSettings channel={channel} roles={roles} />
      </DialogContent>
    </Dialog>
  ) : null;
  const logo = (className: string) => room.logo_path
    ? <MediaImage path={room.logo_path} alt={`${room.name} logosu`} className={cn("shrink-0 object-cover", className)} />
    : <span className={cn("flex shrink-0 items-center justify-center bg-secondary text-primary", className)}><Users className="size-1/2" aria-hidden="true" /></span>;

  // A group is a private chat, laid out like a messenger: no banner, no tabs, with its own voice chat.
  if (room.kind === "group") {
    return (
      <GroupView room={room}>
        {channel ? <Chat communityId={id} channel={channel} canModerate={owner} canWrite rolesOf={() => []} /> : <p className="flex-1 py-10 text-center text-sm text-muted-foreground">{channels.isError ? "Sohbet yüklenemedi." : "Yükleniyor…"}</p>}
      </GroupView>
    );
  }

  if (managing) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-4">
        <Button asChild variant="ghost"><Link to="/topluluklar/$communityId" params={{ communityId: id }} search={{ sekme: tab, yonet: "" }}><ArrowLeft />{room.name}</Link></Button>
        <CommunityManage room={room} isOwner={owner} perms={perms} />
      </div>
    );
  }

  // The chat fills the whole screen: slim header, tabs, messages, composer.
  if (tab === "sohbet" && joined) {
    return (
      <div className="mx-auto flex h-dvh w-full max-w-3xl flex-col overflow-hidden bg-background pb-[env(safe-area-inset-bottom)]" data-testid="community-chat">
        <header className="grid shrink-0 grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 px-2 py-2">
          <Link to="/topluluklar/$communityId" params={{ communityId: id }} search={{ sekme: "gonderiler", yonet: "" }} aria-label="Topluluk sayfasına dön" className="flex size-10 items-center justify-center rounded-full"><ArrowLeft className="size-6" /></Link>
          {logo("size-10 rounded-full")}
          <div className="min-w-0">
            <h1 className="truncate font-sans text-base font-extrabold">{room.name}</h1>
            <p className="truncate text-xs text-muted-foreground">Topluluk sohbeti · {memberCount.toLocaleString("tr-TR")} üye</p>
          </div>
          {menu("flex size-10 items-center justify-center rounded-full")}
        </header>
        <TabBar id={id} tab={tab} liveCount={liveRooms.length} />
        {channel ? <Chat communityId={id} channel={channel} canModerate={perms.messages} canWrite={canWriteChannel(channel, perms.channels, myRoleIds)} rolesOf={rolesOf} /> : <p className="flex-1 py-10 text-center text-sm text-muted-foreground">{channels.isError ? "Sohbet yüklenemedi." : "Yükleniyor…"}</p>}
        {settingsDialog}
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <header>
        <div className="relative">
          {room.banner_path ? <MediaImage path={room.banner_path} alt={`${room.name} bannerı`} className="h-44 w-full object-cover sm:h-56" /> : <div className="h-32 w-full bg-secondary" aria-hidden="true" />}
          <button type="button" aria-label="Geri" onClick={() => router.history.back()} className={cn(ROUND, "absolute left-3 top-[calc(0.75rem+env(safe-area-inset-top))]")}><ArrowLeft className="size-6" /></button>
          <div className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))]">{menu(ROUND)}</div>
          <div className="absolute -bottom-9 left-4">{logo("size-20 rounded-2xl border-4 border-background")}</div>
        </div>
        <div className="space-y-3 px-4 pt-12">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="min-w-0 break-words text-2xl font-extrabold uppercase leading-tight">{room.name}</h1>
            {liveRooms.length > 0 ? <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-destructive px-2 py-0.5 text-xs font-extrabold text-white"><span aria-hidden="true" className="size-1.5 rounded-full bg-white" />{liveRooms.length} CANLI</span> : null}
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground" data-testid="community-stats">
            <span><b className="text-foreground">{memberCount.toLocaleString("tr-TR")}</b> üye</span>
            <span><b className="text-foreground">{(stats.data?.posts ?? 0).toLocaleString("tr-TR")}</b> gönderi</span>
            <span>{room.game ?? (room.kind === "group" ? "Grup" : "Topluluk")}</span>
          </p>
          {room.description ? <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{room.description}</p> : null}
          {founder.data ? (
            <Link to="/u/$username" params={{ username: founder.data.username }} className="flex min-w-0 items-center gap-2">
              <UserAvatar person={founder.data} className="size-9 shrink-0" />
              <span className="truncate font-bold">{founder.data.username}</span>
              <UserBadges userId={founder.data.id} />
              <span className="shrink-0 rounded-md bg-nav-profile px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-background">KURUCU</span>
            </Link>
          ) : null}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            {joined ? (
              <Button variant="secondary" className="h-12 rounded-2xl border border-border font-bold" disabled={owner || membership.isPending} onClick={leave}><Check />Katıldın</Button>
            ) : (
              <Button className="h-12 rounded-2xl font-bold" disabled={membership.isPending || memberships.isPending} onClick={() => membership.mutate()}>Katıl</Button>
            )}
            <Button variant="secondary" size="icon" aria-label="Topluluğu paylaş" className="size-12 rounded-2xl border border-border" onClick={() => void share()}><Share2 /></Button>
          </div>
        </div>
      </header>

      <div className="mt-4"><TabBar id={id} tab={tab} liveCount={liveRooms.length} /></div>

      <div className="px-4 pt-4">
        {!joined ? (
          <p className="py-10 text-center text-muted-foreground">{memberships.isPending ? "Yükleniyor…" : "Gönderileri, sohbeti ve üyeleri görmek için topluluğa katıl."}</p>
        ) : tab === "gonderiler" ? (
          <CommunityPosts communityId={id} />
        ) : tab === "canli" ? (
          liveRooms.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">Şu an oyun odası açan üye yok.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 pt-1">{liveRooms.map((r) => <RoomTile key={r.id} room={r} />)}</div>
          )
        ) : (
          <ul aria-label="Üyeler" className="space-y-1">
            {members.isError ? <li className="py-10 text-center text-muted-foreground">Üyeler yüklenemedi.</li> : null}
            {(members.data ?? []).map((m) => (
              <li key={m.id}>
                <Link to="/u/$username" params={{ username: m.username }} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl px-1 py-2">
                  <UserAvatar person={m} className="size-11" />
                  <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className="truncate font-bold">{m.username}</span>
                    <UserBadges userId={m.id} />
                    {m.id === room.owner_id ? <span className="rounded-md bg-nav-profile px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-background">KURUCU</span> : null}
                    {rolesOf(m.id).map((r) => <span key={r.id} className={cn("rounded-full border border-current px-1.5 text-[10px] font-semibold", roleColorClass(r.color))}>{r.name}</span>)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {settingsDialog}
    </div>
  );
}

/** Posts that live only in this community, with the box members share from. */
function CommunityPosts({ communityId }: { communityId: string }) {
  const me = useMe();
  const client = useQueryClient();
  const posts = useQuery(postsQuery(me.id, { scope: "all", game: "", communityId }));
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const trimmed = text.trim();
  const refresh = () => Promise.all([client.invalidateQueries({ queryKey: ["posts"] }), client.invalidateQueries({ queryKey: ["community-stats", communityId] })]);
  const publish = useMutation({
    mutationFn: async () => createPost({ authorId: me.id, content: trimmed, imagePath: file ? await uploadImage(me.id, file) : null, game: null, communityId }),
    onSuccess: async () => { setText(""); setFile(null); toast.success("Gönderin toplulukta paylaşıldı"); await Promise.all([refresh(), invalidateActivityRewards(client)]); },
    onError: fail,
  });
  return (
    <div className="space-y-4">
      <form className="rounded-2xl border border-border bg-card p-2" onSubmit={(e) => { e.preventDefault(); if ((trimmed || file) && !publish.isPending) publish.mutate(); }}>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
          <input ref={fileInput} type="file" accept="image/*" className="sr-only" aria-label="Gönderi fotoğrafı seç" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
          <Button type="button" variant="ghost" size="icon" aria-label="Fotoğraf ekle" className="text-primary" onClick={() => fileInput.current?.click()}><ImagePlus /></Button>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Bir şeyler paylaş…" aria-label="Toplulukta paylaş" className="h-10 w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground" />
          <Button type="submit" className="rounded-xl font-bold" disabled={(!trimmed && !file) || publish.isPending}>{publish.isPending ? <Loader2 className="animate-spin" /> : null}Paylaş</Button>
        </div>
        {file ? (
          <p className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-2 text-xs text-muted-foreground">
            <span className="truncate">{file.name}</span>
            <button type="button" aria-label="Fotoğrafı kaldır" onClick={() => setFile(null)}><X className="size-4" /></button>
          </p>
        ) : null}
      </form>
      {posts.isPending ? (
        <div className="h-32 animate-pulse rounded-2xl bg-card" aria-hidden="true" />
      ) : posts.isError ? (
        <p className="py-10 text-center text-muted-foreground">Gönderiler yüklenemedi.</p>
      ) : posts.data.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">Bu toplulukta henüz gönderi yok. İlk gönderiyi sen paylaş.</p>
      ) : (
        <div className="space-y-4">{posts.data.map((post) => <PostCard key={post.id} post={post} onDeleted={() => void refresh()} />)}</div>
      )}
    </div>
  );
}

/** The community's single chat: every member's messages, reactions under each, composer at the bottom. */
function Chat({ communityId, channel, canModerate, canWrite, rolesOf }: { communityId: string; channel: Channel; canModerate: boolean; canWrite: boolean; rolesOf: (userId: string) => CommunityRole[] }) {
  const me = useMe();
  const client = useQueryClient();
  const messages = useQuery(communityMessagesQuery(communityId));
  const stickers = useQuery(stickersQuery(communityId));
  const backgroundUrl = useMediaUrl(channel.background_path);
  const [text, setText] = useState("");
  const [stickerPicker, setStickerPicker] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const trimmed = text.trim();
  const key = ["community-messages", communityId];
  const send = useMutation({
    mutationFn: (input: { content: string; stickerId?: string }) => sendCommunityMessage(communityId, channel.id, me.id, input.content, input.stickerId),
    onSuccess: async () => {
      setText("");
      setStickerPicker(false);
      await Promise.all([client.invalidateQueries({ queryKey: key }), client.invalidateQueries({ queryKey: ["my-rooms"] })]);
    },
    onError: fail,
  });
  const remove = useMutation({ mutationFn: deleteCommunityMessage, onSuccess: () => client.invalidateQueries({ queryKey: key }), onError: fail });
  const stickerById = new Map((stickers.data ?? []).map((s) => [s.id, s]));
  const background = CHANNEL_BACKGROUNDS.find((b) => b.id === channel.background)?.className ?? "bg-background";
  const lastId = messages.data?.at(-1)?.id;
  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [lastId]);

  return (
    <>
      <div aria-label="Topluluk mesajları" aria-live="polite" className={cn("relative isolate flex-1 space-y-4 overflow-y-auto px-3 py-4", background)}>
        {backgroundUrl ? <img src={backgroundUrl} alt="" className="pointer-events-none fixed inset-0 -z-10 size-full object-cover opacity-25" /> : null}
        {messages.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Yükleniyor…</p>
        ) : messages.isError ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Mesajlar yüklenemedi.</p>
        ) : messages.data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Henüz mesaj yok. İlk mesajı sen yaz.</p>
        ) : (
          messages.data.map((m) => {
            const sticker = m.sticker_id ? stickerById.get(m.sticker_id) : undefined;
            const role = rolesOf(m.author.id)[0];
            return (
              <div key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-end gap-2" data-testid="community-message">
                <Link to="/u/$username" params={{ username: m.author.username }} aria-label={`${m.author.username} profili`}><UserAvatar person={m.author} className="size-10" /></Link>
                <div className="min-w-0">
                  <p className={cn("flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs font-extrabold", role ? roleColorClass(role.color) : "text-primary")}>
                    <span className="truncate">{m.author.username}</span>
                    <UserBadges userId={m.author.id} />
                    {role ? <span className="rounded-full border border-current px-1.5 text-[10px] font-semibold">{role.name}</span> : null}
                  </p>
                  <div className="mt-0.5 flex">
                    {sticker ? (
                      <MediaImage path={sticker.image_path} alt={`Sticker: ${sticker.name}`} className="size-24 object-contain" />
                    ) : (
                      <BubbleBox bubbleId={m.author.chat_bubble} className="max-w-full rounded-bl-sm">
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                        <p className="mt-0.5 text-right text-[10px] opacity-60"><time dateTime={m.created_at}>{clockTime(m.created_at)}</time></p>
                      </BubbleBox>
                    )}
                  </div>
                  <MessageReactions scope="community" messageId={m.id} rows={m.message_reactions} refreshKey={key} />
                </div>
                {m.author.id === me.id || canModerate ? (
                  <Button variant="ghost" size="icon" aria-label="Mesajı sil" className="size-8 self-center text-muted-foreground" disabled={remove.isPending} onClick={() => remove.mutate(m.id)}><Trash2 className="size-4" /></Button>
                ) : <span />}
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>
      {!canWrite ? (
        <p role="status" className="flex shrink-0 items-center gap-2 border-t border-border p-4 text-sm text-muted-foreground"><Lock className="size-4 shrink-0" aria-hidden="true" />Sohbet kilitli; yalnızca izin verilen roller yazabilir.</p>
      ) : (
        <div className="shrink-0 border-t border-border">
          {stickerPicker ? (
            (stickers.data ?? []).length === 0 ? (
              <p className="px-4 pt-3 text-sm text-muted-foreground">Bu toplulukta henüz sticker yok.</p>
            ) : (
              <div className="grid max-h-44 grid-cols-4 gap-1 overflow-y-auto p-2 sm:grid-cols-6">
                {(stickers.data ?? []).map((s) => (
                  <Button key={s.id} variant="ghost" className="h-20 p-1" aria-label={`Sticker gönder: ${s.name}`} disabled={send.isPending} onClick={() => send.mutate({ content: `Sticker: ${s.name}`, stickerId: s.id })}>
                    <MediaImage path={s.image_path} alt="" className="size-16 object-contain" />
                  </Button>
                ))}
              </div>
            )
          ) : null}
          <form className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-3" onSubmit={(e) => { e.preventDefault(); if (trimmed && !send.isPending) send.mutate({ content: trimmed }); }}>
            <Button type="button" variant="ghost" size="icon" aria-label="Stickerlar" aria-expanded={stickerPicker} className="size-11 rounded-full border border-border text-primary" onClick={() => setStickerPicker(!stickerPicker)}><Smile /></Button>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Mesaj yaz…" aria-label="Mesaj yaz"
              className="h-11 w-full rounded-full border border-input bg-secondary px-4 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
            <Button type="submit" size="icon" disabled={!trimmed || send.isPending} aria-label="Mesajı gönder" className="size-11 rounded-full bg-primary"><Send /></Button>
          </form>
        </div>
      )}
    </>
  );
}
