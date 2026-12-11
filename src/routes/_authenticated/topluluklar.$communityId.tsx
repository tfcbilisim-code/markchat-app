import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { ArrowLeft, Hash, ImagePlus, Plus, Send, Trash2, Users } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { useMe } from "@/components/mc/use-me";
import { MediaImage, UserAvatar } from "@/components/mc/user-avatar";
import { UserBadges } from "@/components/mc/user-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { channelName } from "@/lib/channels";
import {
  channelsQuery,
  communitiesQuery,
  communityMessagesQuery,
  communityQuery,
  createChannel,
  deleteChannel,
  deleteCommunity,
  joinCommunity,
  sendCommunityMessage,
  updateCommunity,
  uploadImage,
} from "@/lib/data";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ kanal: fallback(z.string(), "").default("") });

export const Route = createFileRoute("/_authenticated/topluluklar/$communityId")({
  validateSearch: zodValidator(searchSchema),
  head: () => pageHead("Topluluk", "Topluluk kanallarında üyelerle sohbet et."),
  component: Room,
});

function Room() {
  const me = useMe();
  const { communityId: id } = Route.useParams();
  const { kanal } = Route.useSearch();
  const client = useQueryClient();
  const navigate = useNavigate();
  const logoInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const { data: room, isPending, isError } = useQuery(communityQuery(id));
  const memberships = useQuery(communitiesQuery(me.id, ""));
  const joined = Boolean(memberships.data?.some((r) => r.id === id && r.joined));
  const channels = useQuery({ ...channelsQuery(id), enabled: joined });
  const channel = channels.data?.find((c) => c.id === kanal) ?? channels.data?.[0];
  const messages = useQuery({ ...communityMessagesQuery(id, channel?.id ?? ""), enabled: joined && Boolean(channel) });
  const [text, setText] = useState("");
  const [newChannel, setNewChannel] = useState("");
  const cleanName = channelName(newChannel);

  const send = useMutation({
    mutationFn: () => sendCommunityMessage(id, channel?.id ?? "", me.id, text.trim()),
    onSuccess: async () => {
      setText("");
      await client.invalidateQueries({ queryKey: ["community-messages", id] });
    },
    onError: (e) => toast.error(e.message),
  });
  const membership = useMutation({
    mutationFn: () => joinCommunity(me.id, id, !joined),
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ["communities"] }), client.invalidateQueries({ queryKey: ["community-channels", id] })]),
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: () => deleteCommunity(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["communities"] });
      await navigate({ to: "/topluluk" });
    },
    onError: (e) => toast.error(e.message),
  });
  const addChannel = useMutation({
    mutationFn: () => createChannel(id, cleanName),
    onSuccess: async (channelId) => {
      setNewChannel("");
      await client.invalidateQueries({ queryKey: ["community-channels", id] });
      await navigate({ to: "/topluluklar/$communityId", params: { communityId: id }, search: { kanal: channelId }, replace: true });
    },
    onError: (e) => toast.error(e.message),
  });
  const removeChannel = useMutation({
    mutationFn: deleteChannel,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["community-channels", id] });
      await navigate({ to: "/topluluklar/$communityId", params: { communityId: id }, search: { kanal: "" }, replace: true });
    },
    onError: (e) => toast.error(e.message),
  });
  const changeImage = useMutation({
    mutationFn: async ({ file, field }: { file: File; field: "logo_path" | "banner_path" }) => {
      const path = await uploadImage(me.id, file);
      await updateCommunity(id, field === "logo_path" ? { logo_path: path } : { banner_path: path });
    },
    onSuccess: async () => {
      toast.success("Topluluk görseli güncellendi");
      await Promise.all([client.invalidateQueries({ queryKey: ["community", id] }), client.invalidateQueries({ queryKey: ["communities"] })]);
    },
    onError: (e) => toast.error(e.message),
  });

  if (isPending) return <p>Yükleniyor…</p>;
  if (isError || !room) return <p>Topluluk bulunamadı.</p>;
  const owner = room.owner_id === me.id;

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
            <Button variant="secondary" size="sm" disabled={membership.isPending} onClick={() => membership.mutate()}>{joined ? "Ayrıl" : "Katıl"}</Button>
            {owner ? (
              <>
                <input ref={logoInput} type="file" accept="image/*" className="hidden" aria-label="Logo dosyası" onChange={(e) => { const file = e.target.files?.[0]; if (file) changeImage.mutate({ file, field: "logo_path" }); e.target.value = ""; }} />
                <input ref={bannerInput} type="file" accept="image/*" className="hidden" aria-label="Banner dosyası" onChange={(e) => { const file = e.target.files?.[0]; if (file) changeImage.mutate({ file, field: "banner_path" }); e.target.value = ""; }} />
                <Button variant="secondary" size="sm" disabled={changeImage.isPending} onClick={() => logoInput.current?.click()}><ImagePlus />Logo</Button>
                <Button variant="secondary" size="sm" disabled={changeImage.isPending} onClick={() => bannerInput.current?.click()}><ImagePlus />Banner</Button>
                <Button variant="ghost" size="sm" onClick={() => { if (window.confirm("Topluluk, kanalları ve mesajları silinsin mi?")) remove.mutate(); }}><Trash2 />Sil</Button>
              </>
            ) : null}
          </div>
        </div>
      </header>

      {!joined ? (
        <p className="py-10 text-center text-muted-foreground">Kanalları görmek için topluluğa katıl.</p>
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
                  search={{ kanal: c.id }}
                  replace
                  aria-current={c.id === channel?.id ? "page" : undefined}
                  className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold", c.id === channel?.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60")}
                >
                  <Hash className="size-4 shrink-0" aria-hidden="true" /><span className="max-w-40 truncate">{c.name}</span>
                </Link>
              ))}
            </nav>
            {owner ? (
              <form className="grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (cleanName) addChannel.mutate(); }}>
                <Input aria-label="Yeni kanal adı" placeholder="yeni-kanal" maxLength={40} value={newChannel} onChange={(e) => setNewChannel(e.target.value)} />
                <Button type="submit" size="icon" aria-label="Kanal ekle" disabled={!cleanName || addChannel.isPending}><Plus /></Button>
              </form>
            ) : null}
          </aside>

          <section aria-label={channel ? `#${channel.name} kanalı` : "Kanal"} className="min-w-0 space-y-4">
            <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border pb-2">
              <h2 className="flex min-w-0 items-center gap-1.5 font-bold"><Hash className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="truncate">{channel?.name ?? "…"}</span></h2>
              {owner && channel && (channels.data?.length ?? 0) > 1 ? (
                <Button variant="ghost" size="icon" aria-label="Kanalı sil" disabled={removeChannel.isPending} onClick={() => { if (window.confirm(`#${channel.name} kanalı ve mesajları silinsin mi?`)) removeChannel.mutate(channel.id); }}><Trash2 /></Button>
              ) : null}
            </header>
            <div aria-label="Kanal mesajları" className="min-h-64 space-y-4">
              {messages.isError ? (
                <p>Mesajlar yüklenemedi.</p>
              ) : messages.data?.length === 0 ? (
                <p className="text-muted-foreground">Bu kanalda henüz mesaj yok.</p>
              ) : (
                messages.data?.map((m) => (
                  <div key={m.id} className="flex gap-3">
                    <UserAvatar person={m.author} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-xs font-bold text-primary"><span className="truncate">{m.author.display_name || m.author.username}</span><UserBadges userId={m.author.id} /></p>
                      <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <form className="flex gap-2 border-t border-border pt-4" onSubmit={(e) => { e.preventDefault(); if (text.trim() && channel) send.mutate(); }}>
              <Input aria-label="Kanala mesaj yaz" placeholder={channel ? `#${channel.name} kanalına yaz…` : "Mesaj yaz…"} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
              <Button size="icon" type="submit" aria-label="Kanala gönder" disabled={send.isPending || !text.trim() || !channel}><Send /></Button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
