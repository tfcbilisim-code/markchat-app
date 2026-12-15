import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Crown, Loader2, Plus, Trash2, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { siDiscord, siInstagram, siKick, siTiktok, siTwitch, siX, siYoutube } from "simple-icons";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addProfilePhoto, gameAccountsQuery, peoplePickQuery, PROFILE_PHOTO_MAX, profileCommunitiesQuery, profilePhotosQuery, relationsQuery, removeProfilePhoto, setRelation,
  supportersQuery, type Author, type ProfileCommunity, type ProfilePhoto,
} from "@/lib/data";
import { CROP_SQUARE } from "@/lib/crop";
import { MAX_RELATIONS, RELATION_KINDS, relationLabel, type RelationKind } from "@/lib/relations";
import { socialLinks, type SocialId } from "@/lib/socials";
import { cn } from "@/lib/utils";

import { gameLogoUrl } from "./game-rooms";
import { CropPick } from "./image-cropper";
import { MediaImage, useMediaUrl, UserAvatar } from "./user-avatar";

const HEADING = "text-base font-bold text-foreground/70";

/** The player's own photo album: up to four square pictures. */
export function ProfileAlbum({ profileId, isMe }: { profileId: string; isMe: boolean }) {
  const client = useQueryClient();
  const photos = useQuery(profilePhotosQuery(profileId));
  const [open, setOpen] = useState<ProfilePhoto | null>(null);
  const refresh = () => client.invalidateQueries({ queryKey: ["profile-photos", profileId] });
  const remove = useMutation({
    mutationFn: removeProfilePhoto,
    onSuccess: async () => { setOpen(null); await refresh(); toast.success("Fotoğraf kaldırıldı"); },
    onError: (e) => toast.error(e.message),
  });
  const list = photos.data ?? [];
  if (!isMe && list.length === 0) return null;
  return (
    <section aria-labelledby="profil-album" className="space-y-3">
      <h2 id="profil-album" className={HEADING}>Fotoğraf albümü{isMe ? ` · ${list.length}/${PROFILE_PHOTO_MAX}` : ""}</h2>
      <ul className="grid grid-cols-4 gap-2">
        {list.map((photo) => (
          <li key={photo.id}>
            <button type="button" aria-label="Fotoğrafı büyüt" data-testid="album-photo" className="block aspect-square w-full overflow-hidden rounded-xl border border-border" onClick={() => setOpen(photo)}>
              <MediaImage path={photo.path} alt="Albüm fotoğrafı" className="size-full object-cover" />
            </button>
          </li>
        ))}
        {isMe && list.length < PROFILE_PHOTO_MAX ? (
          <li>
            <CropPick aspect={CROP_SQUARE} title="Albüm fotoğrafını kırp" label="Albüme fotoğraf ekle" maxWidth={1080}
              className="grid aspect-square w-full place-items-center rounded-xl border border-dashed border-border bg-card/70 text-muted-foreground"
              onCropped={async (file) => { try { await addProfilePhoto(profileId, file); await refresh(); toast.success("Fotoğraf eklendi"); } catch (e) { toast.error(e instanceof Error ? e.message : "Fotoğraf eklenemedi"); } }}>
              <Plus className="size-6" aria-hidden="true" />
            </CropPick>
          </li>
        ) : null}
      </ul>
      <Dialog open={open !== null} onOpenChange={(o) => { if (!o) setOpen(null); }}>
        <DialogContent className="max-w-md p-3">
          <DialogHeader className="sr-only"><DialogTitle>Albüm fotoğrafı</DialogTitle><DialogDescription>Fotoğrafın büyük hali</DialogDescription></DialogHeader>
          {open ? <MediaImage path={open.path} alt="Albüm fotoğrafı" className="aspect-square w-full rounded-lg object-cover" /> : null}
          {isMe && open ? <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(open)}>{remove.isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}Fotoğrafı kaldır</Button> : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Players who sent this profile jetons, biggest total first. */
export function ProfileSupporters({ profileId, isMe }: { profileId: string; isMe: boolean }) {
  const supporters = useQuery(supportersQuery(profileId));
  const list = supporters.data ?? [];
  return (
    <section id="destekciler" aria-labelledby="profil-destekciler" className="scroll-mt-20 space-y-3">
      <h2 id="profil-destekciler" className={HEADING}>Destekleyiciler</h2>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{isMe ? "Sana jeton gönderen oyuncular burada görünür." : "Henüz jeton gönderen olmadı."}</p>
      ) : (
        <ul className="flex gap-3 overflow-x-auto px-2 pb-1 pt-5">
          {list.map((s, index) => (
            <li key={s.id} className="w-24 shrink-0" data-testid="supporter">
              <Link to="/u/$username" params={{ username: s.username }} search={{ tab: "hakkinda" }} className="flex flex-col items-center text-center">
                <span className="relative mb-5">
                  <UserAvatar person={s} className="size-14" />
                  {index < 3 ? <span className={cn("absolute -right-1 -top-1 grid size-5 place-items-center rounded-full text-[10px] font-extrabold text-background", index === 0 ? "bg-nav-profile" : index === 1 ? "bg-foreground/70" : "bg-primary")}>{index + 1}</span> : null}
                </span>
                <span className="w-full truncate text-xs font-bold">{s.username}</span>
                <span className="text-[10px] text-muted-foreground">{s.total.toLocaleString("tr-TR")} jeton</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** People the player labelled (best friend, sibling…). Only the owner adds or removes them, from their own profile. */
export function ProfileRelations({ profileId, isMe }: { profileId: string; isMe: boolean }) {
  const client = useQueryClient();
  const relations = useQuery(relationsQuery(profileId));
  const [adding, setAdding] = useState(false);
  const refresh = () => client.invalidateQueries({ queryKey: ["relations", profileId] });
  const remove = useMutation({ mutationFn: (otherId: string) => setRelation(profileId, otherId, null), onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const list = relations.data ?? [];
  if (!isMe && list.length === 0) return null;
  return (
    <section aria-labelledby="profil-yakinlar" className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="profil-yakinlar" className={HEADING}>Yakınları</h2>
        {isMe && list.length < MAX_RELATIONS ? <Button size="sm" variant="secondary" className="rounded-full" onClick={() => setAdding(true)}><UserPlus />Ekle</Button> : null}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">En iyi arkadaşını, can dostunu, kardeşini ya da moderatörünü buradan ekle.</p>
      ) : (
        <ul className="flex gap-3 overflow-x-auto px-2 pb-1 pt-5">
          {list.map((r) => (
            <li key={r.person.id} data-testid="relation" className="relative w-24 shrink-0">
              <Link to="/u/$username" params={{ username: r.person.username }} search={{ tab: "hakkinda" }} className="flex flex-col items-center text-center">
                <UserAvatar person={r.person} className="size-14" />
                <span className="mt-5 w-full truncate text-xs font-bold">{r.person.username}</span>
                <span className="w-full truncate text-[11px] font-semibold text-primary">{relationLabel(r.kind)}</span>
              </Link>
              {isMe ? <button type="button" aria-label={`${r.person.username} oyuncusunu kaldır`} disabled={remove.isPending} onClick={() => remove.mutate(r.person.id)} className="absolute -top-4 right-0 z-20 grid size-6 place-items-center rounded-full bg-secondary text-muted-foreground shadow-tile"><X className="size-3.5" /></button> : null}
            </li>
          ))}
        </ul>
      )}
      {isMe ? <AddRelation meId={profileId} open={adding} onOpenChange={setAdding} onAdded={refresh} /> : null}
    </section>
  );
}

function AddRelation({ meId, open, onOpenChange, onAdded }: { meId: string; open: boolean; onOpenChange: (open: boolean) => void; onAdded: () => unknown }) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<RelationKind>("best_friend");
  const [picked, setPicked] = useState<Author | null>(null);
  const people = useQuery({ ...peoplePickQuery(meId, search), enabled: open });
  const add = useMutation({
    mutationFn: () => { if (!picked) throw new Error("Bir oyuncu seç"); return setRelation(meId, picked.id, kind); },
    onSuccess: async () => { toast.success(`${picked?.username} eklendi`); setPicked(null); setSearch(""); onOpenChange(false); await onAdded(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Yakınlarına ekle</DialogTitle><DialogDescription>Oyuncuyu ara, ne olduğunu seç. Profilinin Hakkında bölümünde görünür.</DialogDescription></DialogHeader>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Yakınlık">
          {RELATION_KINDS.map((k) => <Button key={k.id} type="button" size="sm" role="radio" aria-checked={kind === k.id} variant={kind === k.id ? "default" : "secondary"} className="rounded-full" onClick={() => setKind(k.id)}>{k.label}</Button>)}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="relation-search">Kullanıcı adı</Label>
          <Input id="relation-search" value={search} autoCapitalize="none" autoComplete="off" placeholder="En az 2 harf yaz" onChange={(e) => { setSearch(e.target.value); setPicked(null); }} />
        </div>
        <ul className="max-h-56 space-y-1 overflow-y-auto">
          {(people.data ?? []).map((p) => (
            <li key={p.id}>
              <button type="button" aria-pressed={picked?.id === p.id} onClick={() => setPicked(p)} className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg border p-2 text-left", picked?.id === p.id ? "border-primary bg-primary/10" : "border-transparent")}>
                <UserAvatar person={p} className="size-8" /><span className="truncate text-sm font-semibold">{p.username}</span>
              </button>
            </li>
          ))}
          {search.trim().length >= 2 && people.data?.length === 0 ? <li className="py-3 text-center text-sm text-muted-foreground">Oyuncu bulunamadı.</li> : null}
        </ul>
        <Button disabled={!picked || add.isPending} onClick={() => add.mutate()}>{add.isPending ? <Loader2 className="animate-spin" /> : <UserPlus />}{picked ? `${picked.username} · ${relationLabel(kind)}` : "Ekle"}</Button>
      </DialogContent>
    </Dialog>
  );
}

/** Communities the player created or joined. */
export function ProfileCommunities({ profileId, isMe }: { profileId: string; isMe: boolean }) {
  const communities = useQuery(profileCommunitiesQuery(profileId));
  const list = communities.data ?? [];
  if (!isMe && list.length === 0) return null;
  return (
    <section aria-labelledby="profil-topluluklar" className="space-y-3">
      <h2 id="profil-topluluklar" className={HEADING}>Toplulukları</h2>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Kurduğun ve katıldığın topluluklar burada görünür.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((c) => <li key={c.id} data-testid="profile-community"><CommunityCard community={c} /></li>)}
        </ul>
      )}
    </section>
  );
}

/** One community as a wide card on its own background picture. */
function CommunityCard({ community: c }: { community: ProfileCommunity }) {
  const banner = useMediaUrl(c.banner_path);
  return (
    <Link to="/topluluklar/$communityId" params={{ communityId: c.id }} search={{ kanal: "", yonet: "" }} className="relative isolate flex h-32 items-end overflow-hidden rounded-2xl border border-border bg-card shadow-tile">
      {banner ? <img src={banner} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-20 size-full object-cover" /> : null}
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-background/90 via-background/45 to-background/10" />
      <span className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
        {c.logo_path ? <MediaImage path={c.logo_path} alt="" className="size-14 rounded-xl object-cover" /> : <span aria-hidden="true" className="grid size-14 place-items-center rounded-xl bg-secondary text-xl font-extrabold">{c.name.slice(0, 1).toUpperCase()}</span>}
        <span className="min-w-0">
          <span className="block truncate text-lg font-extrabold">{c.name}</span>
          {c.game ? <span className="block truncate text-xs font-semibold text-foreground/80">{c.game}</span> : null}
        </span>
        <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold", c.is_owner ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
          {c.is_owner ? <><Crown className="size-3.5" aria-hidden="true" />Kurucu</> : "Üye"}
        </span>
      </span>
    </Link>
  );
}

const SOCIAL_ICONS: Record<SocialId, string> = {
  instagram: siInstagram.path, tiktok: siTiktok.path, youtube: siYoutube.path, twitch: siTwitch.path, kick: siKick.path, x: siX.path, discord: siDiscord.path,
};

/** The player's social accounts, each with its own logo; Discord names are copied since they have no page to open. */
export function ProfileSocials({ links, isMe }: { links: unknown; isMe: boolean }) {
  const list = socialLinks(links);
  if (list.length === 0 && !isMe) return null;
  const PILL = "inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-bold shadow-tile";
  const icon = (id: SocialId) => <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0 fill-current"><path d={SOCIAL_ICONS[id]} /></svg>;
  return (
    <section aria-labelledby="profil-sosyal" className="space-y-3">
      <h2 id="profil-sosyal" className={HEADING}>Sosyal medya</h2>
      {list.length === 0 ? (
        <Link to="/profil-duzenle" search={{ sekme: "bilgiler" }} className="block text-sm text-muted-foreground hover:text-foreground">Sosyal medya hesaplarını profiline ekle.</Link>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {list.map((s) => (
            <li key={s.id} className="min-w-0 max-w-full" data-testid="profile-social">
              {s.url ? (
                <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.label}: ${s.handle}`} className={PILL}>{icon(s.id)}<span className="truncate">{s.handle}</span></a>
              ) : (
                <button type="button" aria-label={`${s.label} adını kopyala: ${s.handle}`} className={PILL}
                  onClick={() => void navigator.clipboard.writeText(s.handle).then(() => toast.success(`${s.label} adı kopyalandı`), () => toast.error("Kopyalanamadı"))}>
                  {icon(s.id)}<span className="truncate">{s.handle}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Games the player plays, each with its logo and in-game name when shared. */
export function ProfileGames({ profileId, games, isMe }: { profileId: string; games: string[]; isMe: boolean }) {
  const accounts = useQuery(gameAccountsQuery(profileId));
  if (games.length === 0) return isMe ? (
    <section className="space-y-2"><h2 className={HEADING}>Oynadığı oyunlar</h2><Link to="/profil-duzenle" search={{ sekme: "bilgiler" }} className="block text-sm text-muted-foreground hover:text-foreground">Oynadığın oyunları profiline ekle.</Link></section>
  ) : null;
  return (
    <section aria-labelledby="profil-oyunlar" className="space-y-3">
      <h2 id="profil-oyunlar" className={HEADING}>Oynadığı oyunlar</h2>
      <ul className="space-y-2">
        {games.map((g) => {
          const account = accounts.data?.find((a) => a.game === g);
          const logo = gameLogoUrl(g);
          return (
            <li key={g} data-testid="profile-game" className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-card/90 p-2.5">
              {logo ? <img src={logo} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-lg" /> : <span aria-hidden="true" className="grid size-12 place-items-center rounded-lg bg-secondary text-lg font-extrabold">{g.slice(0, 1)}</span>}
              <div className="min-w-0">
                <Link to="/akis" search={{ tab: "all", game: g }} className="block truncate font-bold hover:text-primary">{g}</Link>
                {account && (account.game_name || account.game_uid) ? (
                  <p className="truncate text-xs text-muted-foreground"><span className="select-all">{[account.game_name, account.game_uid].filter(Boolean).join(" · ")}</span></p>
                ) : isMe ? (
                  <Link to="/oyunlarim" className="text-xs text-muted-foreground hover:text-foreground">Oyun içi adını ve ID'ni ekle</Link>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
