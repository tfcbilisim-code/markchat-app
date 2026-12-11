import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/integrations/supabase/types";
import { PERMISSIONS, ROLE_COLORS, roleColorClass, type CommunityPerm } from "@/lib/communities";
import {
  addSticker,
  communityMembersQuery,
  communityRolesQuery,
  createRole,
  deleteCommunity,
  deleteRole,
  deleteSticker,
  setMemberRole,
  stickersQuery,
  updateCommunity,
  updateRole,
  uploadImage,
} from "@/lib/data";
import { cn } from "@/lib/utils";

import { useMe } from "./use-me";
import { MediaImage, UserAvatar } from "./user-avatar";

const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "İşlem tamamlanamadı");
const SECTION = "space-y-4 rounded-xl border border-border bg-card p-4";

function General({ room, isOwner }: { room: Tables<"communities">; isOwner: boolean }) {
  const me = useMe();
  const client = useQueryClient();
  const navigate = useNavigate();
  const logoInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(room.name);
  const [description, setDescription] = useState(room.description);
  const refresh = () => Promise.all(["community", "communities", "my-rooms"].map((key) => client.invalidateQueries({ queryKey: [key] })));
  const save = useMutation({
    mutationFn: () => updateCommunity(room.id, { name: name.trim(), description: description.trim() }),
    onSuccess: async () => {
      toast.success("Topluluk bilgileri kaydedildi");
      await refresh();
    },
    onError: fail,
  });
  const image = useMutation({
    mutationFn: async ({ file, field }: { file: File; field: "logo_path" | "banner_path" }) => {
      const path = await uploadImage(me.id, file);
      await updateCommunity(room.id, field === "logo_path" ? { logo_path: path } : { banner_path: path });
    },
    onSuccess: async () => {
      toast.success("Topluluk görseli güncellendi");
      await refresh();
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => deleteCommunity(room.id),
    onSuccess: async () => {
      await refresh();
      await navigate({ to: "/topluluk" });
    },
    onError: fail,
  });
  return (
    <section aria-labelledby="genel-baslik" className={SECTION}>
      <h2 id="genel-baslik" className="text-lg font-bold">Genel</h2>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (name.trim().length >= 2) save.mutate(); }}>
        <div className="space-y-1.5">
          <Label htmlFor="room-name">Ad</Label>
          <Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="room-description">Açıklama</Label>
          <Textarea id="room-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
        </div>
        <Button type="submit" disabled={save.isPending || name.trim().length < 2}>{save.isPending ? <Loader2 className="animate-spin" /> : null}Kaydet</Button>
      </form>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <input ref={logoInput} type="file" accept="image/*" className="hidden" aria-label="Logo dosyası" onChange={(e) => { const file = e.target.files?.[0]; if (file) image.mutate({ file, field: "logo_path" }); e.target.value = ""; }} />
        <input ref={bannerInput} type="file" accept="image/*" className="hidden" aria-label="Banner dosyası" onChange={(e) => { const file = e.target.files?.[0]; if (file) image.mutate({ file, field: "banner_path" }); e.target.value = ""; }} />
        <Button variant="secondary" size="sm" disabled={image.isPending} onClick={() => logoInput.current?.click()}><ImagePlus />Logoyu değiştir</Button>
        <Button variant="secondary" size="sm" disabled={image.isPending} onClick={() => bannerInput.current?.click()}><ImagePlus />Bannerı değiştir</Button>
        {isOwner ? (
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled={remove.isPending} onClick={() => { if (window.confirm("Topluluk, kanalları ve mesajları silinsin mi?")) remove.mutate(); }}><Trash2 />Topluluğu sil</Button>
        ) : null}
      </div>
    </section>
  );
}

function Roles({ communityId }: { communityId: string }) {
  const client = useQueryClient();
  const { data } = useQuery(communityRolesQuery(communityId));
  const members = useQuery(communityMembersQuery(communityId));
  const [name, setName] = useState("");
  const refresh = () => client.invalidateQueries({ queryKey: ["community-roles", communityId] });
  const add = useMutation({ mutationFn: () => createRole(communityId, name.trim()), onSuccess: () => { setName(""); return refresh(); }, onError: fail });
  const change = useMutation({ mutationFn: (input: { id: string; patch: Parameters<typeof updateRole>[1] }) => updateRole(input.id, input.patch), onSuccess: refresh, onError: fail });
  const remove = useMutation({ mutationFn: deleteRole, onSuccess: refresh, onError: fail });
  const assign = useMutation({ mutationFn: (input: { userId: string; roleId: string; on: boolean }) => setMemberRole(communityId, input.userId, input.roleId, input.on), onSuccess: refresh, onError: fail });
  const roles = data?.roles ?? [];
  const has = (userId: string, roleId: string) => Boolean(data?.assignments.some((a) => a.user_id === userId && a.role_id === roleId));
  return (
    <>
      <section aria-labelledby="roller-baslik" className={SECTION}>
        <h2 id="roller-baslik" className="text-lg font-bold">Roller ve izinler</h2>
        <form className="grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) add.mutate(); }}>
          <Input aria-label="Yeni rol adı" placeholder="Yeni rol adı (ör. Moderatör)" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={!name.trim() || add.isPending}><Plus />Rol ekle</Button>
        </form>
        {roles.length === 0 ? <p className="text-sm text-muted-foreground">Henüz rol yok. Rol ekleyip izinlerini seç, sonra üyelere ver.</p> : null}
        <ul className="space-y-3">
          {roles.map((role) => (
            <li key={role.id} aria-label={`${role.name} rolü`} className="space-y-3 rounded-lg border border-border p-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <h3 className={cn("truncate font-bold", roleColorClass(role.color))}>{role.name}</h3>
                <Button variant="ghost" size="icon" aria-label={`${role.name} rolünü sil`} disabled={remove.isPending} onClick={() => { if (window.confirm(`${role.name} rolü silinsin mi?`)) remove.mutate(role.id); }}><Trash2 /></Button>
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Rol rengi">
                {ROLE_COLORS.map((c) => (
                  <button key={c.id} type="button" aria-pressed={role.color === c.id} onClick={() => change.mutate({ id: role.id, patch: { color: c.id } })} className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", c.className, role.color === c.id ? "border-current" : "border-border")}>
                    {c.label}
                  </button>
                ))}
              </div>
              {PERMISSIONS.map((p) => (
                <div key={p.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0">
                    <Label htmlFor={`${role.id}-${p.key}`}>{p.label}</Label>
                    <p className="text-xs text-muted-foreground">{p.hint}</p>
                  </div>
                  <Switch id={`${role.id}-${p.key}`} checked={role[p.key]} disabled={change.isPending} onCheckedChange={(checked) => change.mutate({ id: role.id, patch: { [p.key]: checked } })} />
                </div>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="uyeler-baslik" className={SECTION}>
        <h2 id="uyeler-baslik" className="text-lg font-bold">Üyeler · {members.data?.length ?? "—"}</h2>
        {roles.length === 0 ? <p className="text-sm text-muted-foreground">Üyelere rol vermek için önce bir rol ekle.</p> : null}
        <ul className="divide-y divide-border">
          {(members.data ?? []).map((member) => (
            <li key={member.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3">
              <UserAvatar person={member} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{member.display_name || member.username}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={`${member.username} rolleri`}>
                  {roles.map((role) => {
                    const on = has(member.id, role.id);
                    return (
                      <button key={role.id} type="button" aria-pressed={on} disabled={assign.isPending} onClick={() => assign.mutate({ userId: member.id, roleId: role.id, on: !on })} className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", on ? cn("border-current bg-secondary", roleColorClass(role.color)) : "border-border text-muted-foreground")}>
                        {role.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Stickers({ communityId }: { communityId: string }) {
  const me = useMe();
  const client = useQueryClient();
  const { data: stickers = [] } = useQuery(stickersQuery(communityId));
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const refresh = () => client.invalidateQueries({ queryKey: ["community-stickers", communityId] });
  const add = useMutation({
    mutationFn: () => {
      if (!file) throw new Error("Bir görsel seç");
      return addSticker(communityId, me.id, name.trim(), file);
    },
    onSuccess: () => {
      setName("");
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      toast.success("Sticker eklendi");
      return refresh();
    },
    onError: fail,
  });
  const remove = useMutation({ mutationFn: deleteSticker, onSuccess: refresh, onError: fail });
  return (
    <section aria-labelledby="sticker-baslik" className={SECTION}>
      <h2 id="sticker-baslik" className="text-lg font-bold">Topluluk stickerları</h2>
      <form className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={(e) => { e.preventDefault(); if (name.trim() && file) add.mutate(); }}>
        <Input aria-label="Sticker adı" placeholder="Sticker adı" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
        <Input ref={fileInput} aria-label="Sticker görseli" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Button type="submit" disabled={!name.trim() || !file || add.isPending}>{add.isPending ? <Loader2 className="animate-spin" /> : <Plus />}Ekle</Button>
      </form>
      {stickers.length === 0 ? (
        <p className="text-sm text-muted-foreground">Henüz sticker yok. Eklediğin stickerları üyeler kanallarda gönderebilir.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {stickers.map((s) => (
            <li key={s.id} className="relative rounded-lg border border-border p-2 text-center">
              <MediaImage path={s.image_path} alt={s.name} className="mx-auto size-16 object-contain" />
              <p className="mt-1 truncate text-xs">{s.name}</p>
              <Button variant="ghost" size="icon" aria-label={`${s.name} stickerını sil`} className="absolute right-0 top-0 size-7" disabled={remove.isPending} onClick={() => remove.mutate(s.id)}><Trash2 className="size-4" /></Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Management screen of a community: what each section shows depends on the member's permissions. */
export function CommunityManage({ room, isOwner, perms }: { room: Tables<"communities">; isOwner: boolean; perms: Record<CommunityPerm, boolean> }) {
  return (
    <div className="space-y-4">
      {perms.community ? <General room={room} isOwner={isOwner} /> : null}
      {isOwner ? <Roles communityId={room.id} /> : null}
      {perms.stickers ? <Stickers communityId={room.id} /> : null}
    </div>
  );
}
