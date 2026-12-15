import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { ArrowLeft, Hash, ImagePlus, Lock, Plus, Send, Settings, Smile, Trash2, Users } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { CommunityManage } from "@/components/mc/community-manage";
import { BubbleBox } from "@/components/mc/chat-bubble";
import { useMe } from "@/components/mc/use-me";
import { MediaImage, useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { UserBadges } from "@/components/mc/user-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { channelName } from "@/lib/channels";
import { canWriteChannel, CHANNEL_BACKGROUNDS, communityPerms, roleColorClass } from "@/lib/communities";
import {
  channelsQuery,
  communitiesQuery,
  communityMessagesQuery,
  communityQuery,
  communityRolesQuery,
  createChannel,
  deleteChannel,
  deleteCommunityMessage,
  joinCommunity,
  sendCommunityMessage,
  stickersQuery,
  updateChannel,
  uploadImage,
  type Channel,
  type CommunityRole,
} from "@/lib/data";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ kanal: fallback(z.string(), "").default(""), yonet: fallback(z.string(), "").default("") });

export const Route = createFileRoute("/_authenticated/topluluklar/$communityId")({
  validateSearch: zodValidator(searchSchema),
  head: () => pageHead("Topluluk", "Topluluk kanallarında üyelerle sohbet et."),
  component: Room,
});

const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "İşlem tamamlanamadı");

/** Lock, writer roles, background and removal of one channel; shown to channel managers. */
function ChannelSettings({ channel, roles, canDelete, onDeleted }: { channel: Channel; roles: CommunityRole[]; canDelete: boolean; onDeleted: () => void }) {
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
  const remove = useMutation({ mutationFn: () => deleteChannel(channel.id), onSuccess: async () => { await refresh(); onDeleted(); }, onError: fail });
  const busy = change.isPending || photo.isPending || remove.isPending;
  return (
    <div aria-label="Kanal ayarları" role="group" className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <Label htmlFor="channel-lock">Kanalı kilitle</Label>
          <p className="text-xs text-muted-foreground">Kilitliyken yalnızca yöneticiler ve seçtiğin roller yazabilir; herkes okumaya devam eder.</p>
        </div>
        <Switch id="channel-lock" checked={channel.locked} disabled={busy} onCheckedChange={(locked) => change.mutate({ locked })} />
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
      <div className="space-y-2" role="group" aria-label="Kanal arka planı">
        <p className="text-sm font-medium">Mesaj arka planı</p>
        <div className="flex flex-wrap gap-2">
          {CHANNEL_BACKGROUNDS.map((b) => (
            <Button key={b.id} variant={channel.background === b.id && !channel.background_path ? "secondary" : "ghost"} size="sm" aria-pressed={channel.background === b.id && !channel.background_path} disabled={busy} onClick={() => change.mutate({ background: b.id, background_path: null })}>{b.label}</Button>
          ))}
          <Button variant={channel.background_path ? "secondary" : "ghost"} size="sm" disabled={busy} onClick={() => fileInput.current?.click()}><ImagePlus />Fotoğraf</Button>
          <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-label="Kanal arka plan fotoğrafı" onChange={(e) => { const file = e.target.files?.[0]; if (file) photo.mutate(file); e.target.value = ""; }} />
        </div>
      </div>
      {canDelete ? (
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled={busy} onClick={() => { if (window.confirm(`#${channel.name} kanalı ve mesajları silinsin mi?`)) remove.mutate(); }}><Trash2 />Kanalı sil</Button>
      ) : null}
    </div>
  );
}

function Room() {
  const me = useMe();
  const { communityId: id } = Route.useParams();
  const { kanal, yonet } = Route.useSearch();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { data: room, isPending, isError } = useQuery(communityQuery(id));
  const memberships = useQuery(communitiesQuery(me.id, ""));
  const joined = Boolean(memberships.data?.some((r) => r.id === id && r.joined));
  const channels = useQuery({ ...channelsQuery(id), enabled: joined });
  const roleData = useQuery({ ...communityRolesQuery(id), enabled: joined });
  const stickers = useQuery({ ...stickersQuery(id), enabled: joined });
  const channel = channels.data?.find((c) => c.id === kanal) ?? channels.data?.[0];
  const messages = useQuery({ ...communityMessagesQuery(id, channel?.id ?? ""), enabled: joined && Boolean(channel) });
  const backgroundUrl = useMediaUrl(channel?.background_path);
  const [text, setText] = useState("");
  const [newChannel, setNewChannel] = useState("");
  const [channelSettings, setChannelSettings] = useState(false);
  const [stickerPicker, setStickerPicker] = useState(false);
  const cleanName = channelName(newChannel);

  const send = useMutation({
    mutationFn: (input: { content: string; stickerId?: string }) => sendCommunityMessage(id, channel?.id ?? "", me.id, input.content, input.stickerId),
    onSuccess: async () => {
      setText("");
      setStickerPicker(false);
      await Promise.all([client.invalidateQueries({ queryKey: ["community-messages", id] }), client.invalidateQueries({ queryKey: ["my-rooms"] })]);
    },
    onError: fail,
  });
  const removeMessage = useMutation({ mutationFn: deleteCommunityMessage, onSuccess: () => client.invalidateQueries({ queryKey: ["community-messages", id] }), onError: fail });
  const membership = useMutation({
    mutationFn: () => joinCommunity(me.id, id, !joined),
    onSuccess: () => Promise.all(["communities", "community-channels", "community-roles", "my-rooms"].map((key) => client.invalidateQueries({ queryKey: [key] }))),
    onError: fail,
  });
  const addChannel = useMutation({
    mutationFn: () => createChannel(id, cleanName),
    onSuccess: async (channelId) => {
      setNewChannel("");
      await client.invalidateQueries({ queryKey: ["community-channels", id] });
      await navigate({ to: "/topluluklar/$communityId", params: { communityId: id }, search: { kanal: channelId, yonet: "" }, replace: true });
    },
    onError: fail,
  });

  if (isPending) return <p>Yükleniyor…</p>;
  if (isError || !room) return <p>Topluluk bulunamadı.</p>;
  const owner = room.owner_id === me.id;
  const roles = roleData.data?.roles ?? [];
  const assignments = roleData.data?.assignments ?? [];
  const myRoleIds = assignments.filter((a) => a.user_id === me.id).map((a) => a.role_id);
  const perms = communityPerms(owner, roles.filter((r) => myRoleIds.includes(r.id)));
  const canManage = joined && (perms.community || perms.stickers);
  const managing = canManage && yonet === "1";
  const canWrite = channel ? canWriteChannel(channel, perms.channels, myRoleIds) : false;
  const rolesOf = (userId: string) => roles.filter((r) => assignments.some((a) => a.user_id === userId && a.role_id === r.id));
  const stickerById = new Map((stickers.data ?? []).map((s) => [s.id, s]));
  const background = CHANNEL_BACKGROUNDS.find((b) => b.id === channel?.background)?.className ?? "bg-background";

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Button asChild variant="ghost"><Link to="/topluluk"><ArrowLeft />Topluluklar</Link></Button>

      <header className="overflow-hidden rounded-xl border border-border bg-card">
        {room.banner_path ? (
          <MediaImage path={room.banner_path} alt={`${room.name} bannerı`} className="h-28 w-full object-cover sm:h-40" />
        ) : (
          <div className="h-20 w-full bg-secondary" aria-hidden="true" />
        )}
        <div className="px-4 pb-4">
          <div className="-mt-8 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
            {room.logo_path ? (
              <MediaImage path={room.logo_path} alt={`${room.name} logosu`} className="size-20 shrink-0 rounded-2xl border-4 border-card object-cover" />
            ) : (
              <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl border-4 border-card bg-secondary text-primary"><Users className="size-9" /></span>
            )}
            <div className="min-w-0 pb-1">
              <h1 className="truncate text-xl font-bold">{room.name}</h1>
              <p className="text-xs text-primary">{room.kind === "group" ? "Grup" : "Topluluk"}</p>
            </div>
          </div>
          {room.description ? <p className="mt-3 break-words text-sm text-muted-foreground">{room.description}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {owner ? null : <Button variant="secondary" size="sm" disabled={membership.isPending} onClick={() => membership.mutate()}>{joined ? "Ayrıl" : "Katıl"}</Button>}
            {canManage ? (
              <Button asChild variant={managing ? "default" : "secondary"} size="sm">
                <Link to="/topluluklar/$communityId" params={{ communityId: id }} search={{ kanal, yonet: managing ? "" : "1" }} replace>
                  <Settings />{managing ? "Sohbete dön" : "Yönet"}
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      {!joined ? (
        <p className="py-10 text-center text-muted-foreground">Kanalları görmek için topluluğa katıl.</p>
      ) : managing ? (
        <CommunityManage room={room} isOwner={owner} perms={perms} />
      ) : (
        <div className="gap-4 sm:grid sm:grid-cols-[12rem_minmax(0,1fr)]">
          <aside className="mb-4 space-y-3 sm:mb-0">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Kanallar</h2>
            <nav aria-label="Kanallar" className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-col sm:overflow-visible">
              {(channels.data ?? []).map((c) => (
                <Link
                  key={c.id}
                  to="/topluluklar/$communityId"
                  params={{ communityId: id }}
                  search={{ kanal: c.id, yonet: "" }}
                  replace
                  aria-current={c.id === channel?.id ? "page" : undefined}
                  className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold", c.id === channel?.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60")}
                >
                  {c.locked ? <Lock className="size-4 shrink-0" aria-label="Kilitli" /> : <Hash className="size-4 shrink-0" aria-hidden="true" />}
                  <span className="max-w-40 truncate">{c.name}</span>
                </Link>
              ))}
            </nav>
            {perms.channels ? (
              <form className="grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (cleanName) addChannel.mutate(); }}>
                <Input aria-label="Yeni kanal adı" placeholder="yeni-kanal" maxLength={40} value={newChannel} onChange={(e) => setNewChannel(e.target.value)} />
                <Button type="submit" size="icon" aria-label="Kanal ekle" disabled={!cleanName || addChannel.isPending}><Plus /></Button>
              </form>
            ) : null}
          </aside>

          <section aria-label={channel ? `#${channel.name} kanalı` : "Kanal"} className="min-w-0 space-y-4">
            <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border pb-2">
              <h2 className="flex min-w-0 items-center gap-1.5 font-bold">
                {channel?.locked ? <Lock className="size-5 shrink-0 text-muted-foreground" aria-label="Kilitli kanal" /> : <Hash className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                <span className="truncate">{channel?.name ?? "…"}</span>
              </h2>
              {perms.channels && channel ? (
                <Button variant={channelSettings ? "secondary" : "ghost"} size="icon" aria-label="Kanal ayarları" aria-expanded={channelSettings} onClick={() => setChannelSettings(!channelSettings)}><Settings /></Button>
              ) : null}
            </header>
            {perms.channels && channel && channelSettings ? (
              <ChannelSettings
                channel={channel}
                roles={roles}
                canDelete={(channels.data?.length ?? 0) > 1}
                onDeleted={() => void navigate({ to: "/topluluklar/$communityId", params: { communityId: id }, search: { kanal: "", yonet: "" }, replace: true })}
              />
            ) : null}
            <div aria-label="Kanal mesajları" className={cn("relative isolate min-h-64 space-y-4 overflow-hidden rounded-xl p-3", background)}>
              {backgroundUrl ? <img src={backgroundUrl} alt="" className="pointer-events-none absolute inset-0 -z-10 size-full object-cover opacity-25" /> : null}
              {messages.isError ? (
                <p>Mesajlar yüklenemedi.</p>
              ) : messages.data?.length === 0 ? (
                <p className="text-muted-foreground">Bu kanalda henüz mesaj yok.</p>
              ) : (
                messages.data?.map((m) => {
                  const sticker = m.sticker_id ? stickerById.get(m.sticker_id) : undefined;
                  return (
                    <div key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3">
                      <UserAvatar person={m.author} />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-bold text-primary">
                          <span className="truncate">{m.author.username}</span>
                          <UserBadges userId={m.author.id} />
                          {rolesOf(m.author.id).map((r) => (
                            <span key={r.id} className={cn("rounded-full border border-current px-1.5 text-[10px] font-semibold", roleColorClass(r.color))}>{r.name}</span>
                          ))}
                        </p>
                        {sticker ? (
                          <MediaImage path={sticker.image_path} alt={`Sticker: ${sticker.name}`} className="mt-1 size-24 object-contain" />
                        ) : (
                          <div className="mt-0.5 flex"><BubbleBox bubbleId={m.author.chat_bubble} className="max-w-full rounded-none bg-transparent p-0 text-foreground"><p className="whitespace-pre-wrap break-words">{m.content}</p></BubbleBox></div>
                        )}
                      </div>
                      {m.author.id === me.id || perms.messages ? (
                        <Button variant="ghost" size="icon" aria-label="Mesajı sil" className="size-8 text-muted-foreground" disabled={removeMessage.isPending} onClick={() => removeMessage.mutate(m.id)}><Trash2 className="size-4" /></Button>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
            {!channel ? null : !canWrite ? (
              <p role="status" className="flex items-center gap-2 border-t border-border pt-4 text-sm text-muted-foreground"><Lock className="size-4 shrink-0" aria-hidden="true" />Bu kanal kilitli; yalnızca izin verilen roller yazabilir.</p>
            ) : (
              <div className="space-y-2 border-t border-border pt-4">
                {stickerPicker ? (
                  (stickers.data ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">Bu toplulukta henüz sticker yok.</p>
                  ) : (
                    <div className="grid max-h-44 grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-6">
                      {(stickers.data ?? []).map((s) => (
                        <Button key={s.id} variant="ghost" className="h-20 p-1" aria-label={`Sticker gönder: ${s.name}`} disabled={send.isPending} onClick={() => send.mutate({ content: `Sticker: ${s.name}`, stickerId: s.id })}>
                          <MediaImage path={s.image_path} alt="" className="size-16 object-contain" />
                        </Button>
                      ))}
                    </div>
                  )
                ) : null}
                <form className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate({ content: text.trim() }); }}>
                  <Button type="button" variant="ghost" size="icon" aria-label="Stickerlar" aria-expanded={stickerPicker} onClick={() => setStickerPicker(!stickerPicker)}><Smile /></Button>
                  <Input aria-label="Kanala mesaj yaz" placeholder={`#${channel.name} kanalına yaz…`} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
                  <Button size="icon" type="submit" aria-label="Kanala gönder" disabled={send.isPending || !text.trim()}><Send /></Button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
