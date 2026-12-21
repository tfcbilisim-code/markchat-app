import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Camera, Loader2, LogOut, MoreVertical, Phone, Trash2, UserMinus, UserPlus, Users, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addGroupMembers, communityMembersQuery, createCommunity, deleteCommunity, joinCommunity, peoplePickQuery, removeGroupMember, uploadImage, type Author,
} from "@/lib/data";
import { CROP_SQUARE } from "@/lib/crop";
import { GROUP_VOICE_LIMIT } from "@/lib/game-rooms";
import { cn } from "@/lib/utils";

import { CropPick } from "./image-cropper";
import { CommunityVoicePanel, useCommunityVoice } from "./room-voice";
import { useMe } from "./use-me";
import { MediaImage, UserAvatar } from "./user-avatar";

const fail = (e: unknown) => toast.error(e instanceof Error && e.message ? e.message : "İşlem tamamlanamadı");
const GROUP_KEYS = ["communities", "community-members", "community-stats", "my-rooms"];

/** Search box and results for picking players; picked ones show as removable chips. */
function PeoplePicker({ picked, onChange, exclude = [] }: { picked: Author[]; onChange: (next: Author[]) => void; exclude?: string[] }) {
  const me = useMe();
  const [search, setSearch] = useState("");
  const people = useQuery(peoplePickQuery(me.id, search));
  const shown = (people.data ?? []).filter((p) => !exclude.includes(p.id));
  return (
    <div className="space-y-2">
      <Label htmlFor="group-people">Üye ekle</Label>
      <Input id="group-people" value={search} autoCapitalize="none" autoComplete="off" placeholder="Kullanıcı adı ara (en az 2 harf)" onChange={(e) => setSearch(e.target.value)} />
      {picked.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Seçilen üyeler">
          {picked.map((p) => (
            <li key={p.id}><button type="button" aria-label={`${p.username} seçimini kaldır`} onClick={() => onChange(picked.filter((x) => x.id !== p.id))} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold"><span translate="no">{p.username}</span><X className="size-3" aria-hidden="true" /></button></li>
          ))}
        </ul>
      ) : null}
      <ul className="max-h-48 space-y-1 overflow-y-auto">
        {shown.map((p) => {
          const on = picked.some((x) => x.id === p.id);
          return (
            <li key={p.id}>
              <button type="button" aria-pressed={on} onClick={() => onChange(on ? picked.filter((x) => x.id !== p.id) : [...picked, p])} className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg border p-2 text-left", on ? "border-primary bg-primary/10" : "border-transparent")}>
                <UserAvatar person={p} className="size-8" /><span translate="no" className="truncate text-sm font-semibold">{p.username}</span>
              </button>
            </li>
          );
        })}
        {search.trim().length >= 2 && people.data && shown.length === 0 ? <li className="py-3 text-center text-sm text-muted-foreground">Oyuncu bulunamadı.</li> : null}
      </ul>
    </div>
  );
}

/** Starts a private group: a name, an optional picture and the people to add. Nobody else can find or join it. */
export function NewGroupDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const me = useMe();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [picked, setPicked] = useState<Author[]>([]);
  const create = useMutation({
    mutationFn: async () => {
      const id = await createCommunity(me.id, { name: name.trim(), description: "", kind: "group", logoPath: photo ? await uploadImage(me.id, photo) : null, bannerPath: null });
      await addGroupMembers(id, picked.map((p) => p.id));
      return id;
    },
    onSuccess: async (id) => {
      await Promise.all(GROUP_KEYS.map((key) => client.invalidateQueries({ queryKey: [key] })));
      setName(""); setPhoto(null); setPicked([]);
      onOpenChange(false);
      await navigate({ to: "/topluluklar/$communityId", params: { communityId: id }, search: { sekme: "", yonet: "" } });
    },
    onError: fail,
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Yeni grup</DialogTitle><DialogDescription>Gruplar gizlidir: yalnızca eklediğin kişiler görür ve yazar.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (name.trim().length >= 2 && !create.isPending) create.mutate(); }}>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
            <CropPick aspect={CROP_SQUARE} round title="Grup fotoğrafını kırp" label="Grup fotoğrafı seç" maxWidth={512} disabled={create.isPending}
              className="grid size-16 place-items-center rounded-full bg-secondary text-muted-foreground" onCropped={(file) => setPhoto(file)}>
              {photo ? <span className="text-xs font-bold text-primary">Seçildi</span> : <Camera className="size-6" aria-hidden="true" />}
            </CropPick>
            <div className="space-y-1.5">
              <Label htmlFor="group-name">Grup adı</Label>
              <Input id="group-name" value={name} minLength={2} maxLength={60} required disabled={create.isPending} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          <PeoplePicker picked={picked} onChange={setPicked} />
          <Button type="submit" className="w-full" disabled={create.isPending || name.trim().length < 2}>{create.isPending ? <Loader2 className="animate-spin" /> : <Users />}Grubu kur</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type GroupRoom = { id: string; name: string; owner_id: string; logo_path: string | null };

/** A private group, laid out like a messenger chat: picture and name on top, the group call, then the messages. */
export function GroupView({ room, children }: { room: GroupRoom; children: ReactNode }) {
  const me = useMe();
  const client = useQueryClient();
  const navigate = useNavigate();
  const owner = room.owner_id === me.id;
  const members = useQuery(communityMembersQuery(room.id));
  const voice = useCommunityVoice(room.id, me.id);
  const [callOpen, setCallOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [adding, setAdding] = useState<Author[]>([]);
  const refresh = () => Promise.all(GROUP_KEYS.map((key) => client.invalidateQueries({ queryKey: [key] })));
  const leaveList = () => navigate({ to: "/mesajlar", search: { tur: "gruplar" }, replace: true });
  const add = useMutation({ mutationFn: () => addGroupMembers(room.id, adding.map((p) => p.id)), onSuccess: async () => { setAdding([]); await refresh(); toast.success("Üyeler eklendi"); }, onError: fail });
  const remove = useMutation({ mutationFn: (userId: string) => removeGroupMember(room.id, userId), onSuccess: refresh, onError: fail });
  const leave = useMutation({ mutationFn: () => joinCommunity(me.id, room.id, false), onSuccess: async () => { await refresh(); await leaveList(); }, onError: fail });
  const erase = useMutation({ mutationFn: () => deleteCommunity(room.id), onSuccess: async () => { await refresh(); await leaveList(); }, onError: fail });
  const list = members.data ?? [];
  const inCall = voice.speakers.length;

  return (
    <div className="mx-auto flex h-dvh w-full max-w-3xl flex-col overflow-hidden bg-background pb-[env(safe-area-inset-bottom)]" data-testid="group-chat">
      <header className="grid shrink-0 grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] items-center gap-2 px-2 py-2 shadow-tile">
        <Link to="/mesajlar" search={{ tur: "gruplar" }} aria-label="Gruplara dön" className="flex size-10 items-center justify-center rounded-full"><ArrowLeft className="size-6" /></Link>
        {room.logo_path ? <MediaImage path={room.logo_path} alt="" className="size-10 shrink-0 rounded-full object-cover" /> : <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><Users className="size-5" aria-hidden="true" /></span>}
        <button type="button" className="min-w-0 text-left" onClick={() => setMembersOpen(true)}>
          <span translate="no" className="block truncate text-base font-extrabold">{room.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{list.length.toLocaleString("tr-TR")} üye{inCall > 0 ? ` · sesli sohbette ${inCall} kişi` : ""}</span>
        </button>
        <Button variant={voice.joined ? "default" : "ghost"} size="icon" aria-label="Sesli sohbet" aria-expanded={callOpen} className="size-10 rounded-full" onClick={() => setCallOpen(!callOpen)}><Phone /></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Grup seçenekleri" className="size-10 rounded-full"><MoreVertical /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setMembersOpen(true)}><Users />Üyeler</DropdownMenuItem>
            {owner
              ? <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => { if (window.confirm(`${room.name} grubu herkes için silinsin mi?`)) erase.mutate(); }}><Trash2 />Grubu sil</DropdownMenuItem>
              : <DropdownMenuItem onSelect={() => { if (window.confirm(`${room.name} grubundan ayrılmak istiyor musun?`)) leave.mutate(); }}><LogOut />Gruptan ayrıl</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      {callOpen ? (
        <div className="shrink-0 border-b border-border" data-testid="group-voice"><CommunityVoicePanel voice={voice} communityId={room.id} meId={me.id} canModerate={owner} /></div>
      ) : inCall > 0 && !voice.joined ? (
        <button type="button" onClick={() => setCallOpen(true)} className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 bg-primary/15 px-4 py-2 text-left text-sm font-semibold">
          <Phone className="size-4 text-primary" aria-hidden="true" /><span className="truncate">Sesli sohbet sürüyor · {inCall}/{GROUP_VOICE_LIMIT}</span><span className="text-primary">Katıl</span>
        </button>
      ) : null}
      {children}
      <Dialog open={membersOpen} onOpenChange={setMembersOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>Üyeler · {list.length}</DialogTitle><DialogDescription>{owner ? "Gruba yalnızca sen üye ekler ve çıkarırsın." : "Gruba üyeleri kurucu ekler."}</DialogDescription></DialogHeader>
          <ul className="space-y-1" aria-label="Grup üyeleri">
            {list.map((m) => (
              <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2" data-testid="group-member">
                <Link to="/u/$username" params={{ username: m.username }} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg py-1.5">
                  <UserAvatar person={m} className="size-10" />
                  <span className="min-w-0"><span translate="no" className="block truncate font-bold">{m.username}</span>{m.id === room.owner_id ? <span className="text-xs font-semibold text-primary">Kurucu</span> : null}</span>
                </Link>
                {owner && m.id !== me.id ? <Button variant="ghost" size="icon" aria-label={`${m.username} oyuncusunu gruptan çıkar`} disabled={remove.isPending} onClick={() => remove.mutate(m.id)}><UserMinus /></Button> : <span />}
              </li>
            ))}
          </ul>
          {owner ? (
            <div className="space-y-3 border-t border-border pt-3">
              <PeoplePicker picked={adding} onChange={setAdding} exclude={list.map((m) => m.id)} />
              <Button className="w-full" disabled={adding.length === 0 || add.isPending} onClick={() => add.mutate()}>{add.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />}Gruba ekle</Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
