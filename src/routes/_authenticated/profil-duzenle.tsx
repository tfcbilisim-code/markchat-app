import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Check, Eye, History, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { CropPick } from "@/components/mc/image-cropper";
import { useMe } from "@/components/mc/use-me";
import { MediaImage, useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dynamicGamesQuery, updateProfile, uploadImage, walletQuery } from "@/lib/data";
import { CROP_COVER, CROP_SQUARE } from "@/lib/crop";
import { updateProfile, uploadImage, walletQuery } from "@/lib/data";
import { DECORATIONS } from "@/lib/decorations";
import { isValidUsername, normalizeUsername } from "@/lib/format";
import { FRAMES } from "@/lib/frames";
import { GAMES, listedGames, PLATFORMS } from "@/lib/games";
import { pageHead } from "@/lib/head";
import { MARKET_GRID } from "@/lib/market";
import { DEVICES } from "@/lib/presence";
import { CHAT_BUBBLES, SHOP_BADGES } from "@/lib/shop-items";
import { cleanSocials, SOCIALS, socialLinks, type SocialId } from "@/lib/socials";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "fotograf", label: "Fotoğraf" },
  { id: "kapak", label: "Kapak" },
  { id: "cerceve", label: "Çerçeve" },
  { id: "dekorasyon", label: "Dekorasyon" },
  { id: "rozet", label: "Rozet" },
  { id: "balon", label: "Sohbet balonu" },
  { id: "bilgiler", label: "Bilgiler" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export const Route = createFileRoute("/_authenticated/profil-duzenle")({
  validateSearch: z.object({ sekme: z.string().optional() }),
  head: () => ({ meta: [...pageHead("Profili düzenle", "Profil resmini, kapağını, çerçeveni, dekorasyonunu ve bilgilerini düzenle.").meta, { name: "robots", content: "noindex" }] }),
  component: EditProfilePage,
});

const MAX_GAMES = 6;
const CHIP = "rounded-full border px-3.5 py-1.5 text-xs font-semibold";
const CHIP_ON = "border-transparent bg-primary text-primary-foreground";
const CHIP_OFF = "border-border bg-secondary/60 text-muted-foreground";

type Item = { id: number; name: string; url: string };

/** Owned market items in three columns; tapping one tries it on in the preview. */
function ItemGrid({ items, worn, loading, empty, onPick, render }: { items: Item[]; worn: number | null; loading: boolean; empty: string; onPick: (id: number | null) => void; render?: (item: Item) => React.ReactNode }) {
  if (loading) return <p className="py-8 text-center text-sm text-muted-foreground">Yükleniyor…</p>;
  if (items.length === 0) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p className="text-sm text-muted-foreground">{empty}</p>
        <Button asChild variant="secondary" className="rounded-full"><Link to="/magaza">Markete git</Link></Button>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-3 gap-3">
      {items.map((item) => {
        const on = worn === item.id;
        return (
          <li key={item.id}>
            <button type="button" aria-label={item.name} aria-pressed={on} data-testid="owned-item" onClick={() => onPick(on ? null : item.id)}
              className={cn("block w-full rounded-xl border-2 p-1.5", on ? "border-primary bg-primary/10" : "border-transparent")}>
              <span style={MARKET_GRID} className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg">
                {render ? render(item) : <img src={item.url} alt="" loading="lazy" className="size-4/5 object-contain" />}
              </span>
              <span className={cn("mt-1 block truncate text-xs", on ? "font-bold text-primary" : "text-muted-foreground")}>{item.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function EditProfilePage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const { sekme } = Route.useSearch();
  const tab: TabId = TABS.find((t) => t.id === sekme)?.id ?? "fotograf";
  const wallet = useQuery(walletQuery(me.id));
  const dynamicGames = useQuery(dynamicGamesQuery);
  const allGames = Array.from(new Set([...GAMES, ...(dynamicGames.data ?? []).map((g) => g.label)]));
  const [username, setUsername] = useState(me.username);
  const [bio, setBio] = useState(me.bio);
  const [platform, setPlatform] = useState(me.platform ?? "");
  const [devices, setDevices] = useState<string[]>(me.devices);
  const [games, setGames] = useState<string[]>(() => me.favorite.games
  const [avatar, setAvatar] = useState(me.avatar_url);
  const [cover, setCover] = useState(me.cover_url);
  const [about, setAbout] = useState(me.about_background_url);
  const [frame, setFrame] = useState(me.avatar_frame);
  const [decoration, setDecoration] = useState(me.profile_decoration);
  const [badge, setBadge] = useState(me.profile_badge);
  const [bubble, setBubble] = useState(me.chat_bubble);
  const savedSocials = () => Object.fromEntries(socialLinks(me.social_links).map((s) => [s.id, s.handle])) as Partial<Record<SocialId, string>>;
  const [socials, setSocials] = useState(savedSocials);
  const coverUrl = useMediaUrl(cover);
  const usernameOk = isValidUsername(username);

  const save = useMutation({
    mutationFn: () => {
      const checked = cleanSocials(socials);
      if (checked.error) throw new Error(checked.error);
      return updateProfile(me.id, {
        social_links: checked.links,
        display_name: username, username, bio: bio.trim(), platform: platform || null, devices, favorite_games: games,
        avatar_url: avatar, cover_url: cover, about_background_url: about, avatar_frame: frame, profile_decoration: decoration, profile_badge: badge, chat_bubble: bubble,
      });
    },
    onSuccess: async () => {
      toast.success("Profilin kaydedildi");
      await Promise.all(["me", "profile", "posts", "comments", "wallet", "community-messages", "worn-badges"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
      await navigate({ to: "/u/$username", params: { username }, search: { tab: "hakkinda" } });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Profil kaydedilemedi"),
  });

  async function upload(file: File, apply: (path: string) => void) {
    try { apply(await uploadImage(me.id, file)); } catch (error) { toast.error(error instanceof Error ? error.message : "Görsel yüklenemedi"); }
  }

  /** Clears what the open tab changes. */
  function clear() {
    if (tab === "fotograf") setAvatar(me.avatar_url);
    else if (tab === "kapak") { setCover(null); setAbout(null); }
    else if (tab === "cerceve") setFrame(null);
    else if (tab === "dekorasyon") setDecoration(null);
    else if (tab === "rozet") setBadge(null);
    else if (tab === "balon") setBubble(null);
    else { setUsername(me.username); setBio(me.bio); setPlatform(me.platform ?? ""); setDevices(me.devices); setGames(listedGames(me.favorite_games)); setSocials(savedSocials()); }
  }

  const owned = wallet.data;
  const toggle = (list: string[], value: string, max: number) => (list.includes(value) ? list.filter((v) => v !== value) : list.length >= max ? list : [...list, value]);

  return (
    <div className="mx-auto -mt-2 w-full max-w-2xl pb-8">
      <section className="relative isolate overflow-hidden rounded-2xl bg-secondary" aria-label="Ön izleme" data-testid="profile-preview">
        {coverUrl ? <img src={coverUrl} alt="" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-background/50 via-transparent to-background/60" />
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-2">
          <Button variant="ghost" size="icon" aria-label="Geri" className="size-11 [&_svg]:size-6" onClick={() => router.history.back()}><ArrowLeft /></Button>
          <h1 className="truncate text-lg font-extrabold">Ön İzleme</h1>
          <Button disabled={!usernameOk || save.isPending} className="font-extrabold" onClick={() => save.mutate()}>{save.isPending ? <Loader2 className="animate-spin" /> : null}Kaydet</Button>
        </div>
        <div className="flex flex-col items-center px-4 pb-4 pt-4 text-center">
          <UserAvatar person={{ username, display_name: username, avatar_url: avatar, avatar_frame: frame, profile_decoration: decoration }} className="size-28 text-3xl" />
          <p className="mt-9 max-w-full truncate text-2xl font-extrabold">{username || me.username}</p>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 pb-4 pt-10">
          <span className="flex items-center gap-2 text-sm font-bold"><Eye className="size-4" aria-hidden="true" />Ön İzleme</span>
          <Button className="rounded-full font-extrabold uppercase" onClick={clear}><History />Temizle</Button>
        </div>
      </section>

      <nav className="mt-2 flex gap-6 overflow-x-auto border-b border-border px-2" role="tablist" aria-label="Düzenleme bölümleri">
        {TABS.map((t) => (
          <Link key={t.id} to="/profil-duzenle" search={{ sekme: t.id }} replace role="tab" aria-selected={t.id === tab}
            className={cn("shrink-0 whitespace-nowrap border-b-2 py-3.5 text-sm font-extrabold uppercase", t.id === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground")}>
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="px-2 pt-5">
        {tab === "fotograf" ? (
          <div className="space-y-3 text-center">
            <CropPick aspect={CROP_SQUARE} round title="Profil fotoğrafını kırp" label="Fotoğraf seç ve kırp" maxWidth={640} onCropped={(file) => upload(file, setAvatar)} />
            <p className="text-xs text-muted-foreground">Fotoğrafı seçtikten sonra kırpabilir, yakınlaştırabilir ve döndürebilirsin. Üstteki ön izlemede nasıl duracağını görürsün; Kaydet'e basınca profiline geçer.</p>
          </div>
        ) : tab === "kapak" ? (
          <div className="space-y-6">
            <section className="space-y-2">
              <h2 className="text-sm font-bold">Profil kapağı</h2>
              <p className="text-xs text-muted-foreground">Profil fotoğrafının arkasında görünür; ön izlemede hemen görürsün.</p>
              <div className="flex flex-wrap gap-2">
                <CropPick aspect={CROP_COVER} title="Kapağı kırp" label="Kapak seç ve kırp" onCropped={(file) => upload(file, setCover)} />
                {cover ? <Button variant="ghost" className="rounded-full" onClick={() => setCover(null)}><Trash2 />Kaldır</Button> : null}
              </div>
            </section>
            <section className="space-y-2">
              <h2 className="text-sm font-bold">Hakkında arka planı</h2>
              <p className="text-xs text-muted-foreground">Hakkında bölümünün arkasında görünür; kapağı değiştirmez.</p>
              {about ? <MediaImage path={about} alt="Hakkında arka planı ön izlemesi" className="aspect-[4/3] w-40 rounded-xl border border-border object-cover" /> : null}
              <div className="flex flex-wrap gap-2">
                <CropPick aspect={CROP_COVER} title="Hakkında arka planını kırp" label="Arka plan seç ve kırp" onCropped={(file) => upload(file, setAbout)} />
                {about ? <Button variant="ghost" className="rounded-full" onClick={() => setAbout(null)}><Trash2 />Kaldır</Button> : null}
              </div>
            </section>
          </div>
        ) : tab === "cerceve" ? (
          <ItemGrid items={FRAMES.filter((f) => owned?.ownedFrames.includes(f.id))} worn={frame} loading={wallet.isPending} empty="Henüz çerçeven yok. Marketten aldıkların burada görünür." onPick={setFrame}
            render={(item) => <UserAvatar person={{ username, display_name: username, avatar_url: avatar, avatar_frame: item.id }} className="size-3/5 ring-0" />} />
        ) : tab === "dekorasyon" ? (
          <ItemGrid items={DECORATIONS.filter((d) => owned?.ownedDecorations?.includes(d.id))} worn={decoration} loading={wallet.isPending} empty="Henüz dekorasyonun yok. Marketten aldıkların burada görünür." onPick={setDecoration} />
        ) : tab === "rozet" ? (
          <ItemGrid items={SHOP_BADGES.filter((b) => owned?.ownedBadges?.includes(b.id))} worn={badge} loading={wallet.isPending} empty="Henüz rozetin yok. Marketten aldıkların burada görünür." onPick={setBadge} />
        ) : tab === "balon" ? (
          <ItemGrid items={CHAT_BUBBLES.filter((b) => owned?.ownedBubbles?.includes(b.id))} worn={bubble} loading={wallet.isPending} empty="Henüz sohbet balonun yok. Marketten aldıkların burada görünür." onPick={setBubble} />
        ) : (
          <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (usernameOk && !save.isPending) save.mutate(); }}>
            <div className="space-y-1.5">
              <Label htmlFor="username">Kullanıcı adı</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">@</span>
                <Input id="username" value={username} onChange={(e) => setUsername(normalizeUsername(e.target.value))} className="pl-7" aria-describedby="username-hint" aria-invalid={!usernameOk} autoCapitalize="none" autoComplete="off" required />
              </div>
              <p id="username-hint" className={cn("text-xs", usernameOk ? "text-muted-foreground" : "text-destructive")}>3-20 karakter: küçük harf, rakam ve alt çizgi.</p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between"><Label htmlFor="bio">Hakkında</Label><span className="text-xs tabular-nums text-muted-foreground">{bio.length}/280</span></div>
              <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={4} placeholder="Ana rolün, oyun tarzın, ne zaman oynadığın…" />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Platform</legend>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map((p) => <button key={p} type="button" aria-pressed={platform === p} onClick={() => setPlatform(platform === p ? "" : p)} className={cn(CHIP, platform === p ? CHIP_ON : CHIP_OFF)}>{p}</button>)}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Oynadığım cihazlar</legend>
              <div className="flex flex-wrap gap-2">
                {DEVICES.map((d) => <button key={d} type="button" aria-pressed={devices.includes(d)} onClick={() => setDevices(toggle(devices, d, DEVICES.length))} className={cn(CHIP, devices.includes(d) ? CHIP_ON : CHIP_OFF)}>{d}</button>)}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="flex w-full items-center justify-between text-sm font-medium">Oynadığım oyunlar<span className="text-xs font-normal tabular-nums text-muted-foreground">{games.length}/{MAX_GAMES}</span></legend>
              <div className="flex flex-wrap gap-2">
                {allGames.map((g) => {
                  const active = games.includes(g);
                  return (
                    <button key={g} type="button" aria-pressed={active} disabled={!active && games.length >= MAX_GAMES} onClick={() => setGames(toggle(games, g, MAX_GAMES))}
                      className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-40", active ? "border-primary bg-primary/15 text-primary" : CHIP_OFF)}>
                      {active ? <Check className="size-3.5" /> : null}{g}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Sosyal medya hesaplarım</legend>
              <p className="text-xs text-muted-foreground">Kullanıcı adını ya da profil bağlantını yaz; profilinde simgesiyle görünür. Boş bıraktıkların gösterilmez.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {SOCIALS.map((s) => (
                  <div key={s.id} className="space-y-1.5">
                    <Label htmlFor={`social-${s.id}`}>{s.label}</Label>
                    <Input id={`social-${s.id}`} value={socials[s.id] ?? ""} maxLength={120} autoCapitalize="none" autoComplete="off" placeholder={s.placeholder} onChange={(e) => setSocials({ ...socials, [s.id]: e.target.value })} />
                  </div>
                ))}
              </div>
            </fieldset>
            <Button type="submit" disabled={!usernameOk || save.isPending} className="w-full rounded-full font-bold">{save.isPending ? <Loader2 className="animate-spin" /> : null}Kaydet</Button>
          </form>
        )}
      </div>
    </div>
  );
}
