import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, Check, Coins, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { useMediaUrl, UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { buyFrame, updateProfile, uploadImage, walletQuery } from "@/lib/data";
import { canAfford, frameById, FRAMES } from "@/lib/frames";
import { isValidUsername, normalizeUsername } from "@/lib/format";
import { GAMES, PLATFORMS } from "@/lib/games";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ayarlar")({
  head: () => ({
    meta: [
      { title: "Profili düzenle — MarkChat" },
      { name: "description", content: "Kullanıcı adını, platformunu ve favori oyunlarını düzenle." },
      { property: "og:title", content: "Profili düzenle — MarkChat" },
      { property: "og:description", content: "Kullanıcı adını, platformunu ve favori oyunlarını düzenle." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

const MAX_GAMES = 6;

function SettingsPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(me.display_name);
  const [username, setUsername] = useState(me.username);
  const [bio, setBio] = useState(me.bio);
  const [platform, setPlatform] = useState(me.platform ?? "");
  const [games, setGames] = useState<string[]>(me.favorite_games);
  const [avatar, setAvatar] = useState(me.avatar_url);
  const [cover, setCover] = useState(me.cover_url);
  const [frame, setFrame] = useState(me.avatar_frame);
  const coverInput = useRef<HTMLInputElement>(null);
  const coverUrl = useMediaUrl(cover);
  const wallet = useQuery(walletQuery(me.id));
  const balance = Math.max(0, wallet.data?.balance ?? 0);
  const owned = wallet.data?.ownedFrames ?? [];
  const [picked, setPicked] = useState<number | null>(null);
  const pickedFrame = frameById(picked);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["me"] }),
      queryClient.invalidateQueries({ queryKey: ["profile"] }),
      queryClient.invalidateQueries({ queryKey: ["posts"] }),
      queryClient.invalidateQueries({ queryKey: ["comments"] }),
    ]);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const path = await uploadImage(me.id, file);
      await updateProfile(me.id, { avatar_url: path });
      return path;
    },
    onSuccess: (path) => {
      setAvatar(path);
      toast.success("Profil resmin güncellendi");
      return refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Resim yüklenemedi"),
  });

  const changeCover = useMutation({
    mutationFn: async (file: File | null) => {
      const path = file ? await uploadImage(me.id, file) : null;
      await updateProfile(me.id, { cover_url: path });
      return path;
    },
    onSuccess: (path) => {
      setCover(path);
      toast.success(path ? "Profil arka planın güncellendi" : "Profil arka planın kaldırıldı");
      return refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Arka plan yüklenemedi"),
  });

  const equip = useMutation({
    mutationFn: (next: number | null) => updateProfile(me.id, { avatar_frame: next }),
    onSuccess: (_data, next) => {
      setFrame(next);
      toast.success(next === null ? "Çerçeve çıkarıldı" : "Çerçeve takıldı");
      return refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Çerçeve değiştirilemedi"),
  });

  const buy = useMutation({
    mutationFn: async (id: number) => {
      await buyFrame(id);
      await updateProfile(me.id, { avatar_frame: id });
    },
    onSuccess: (_data, id) => {
      setFrame(id);
      setPicked(null);
      toast.success("Çerçeve satın alındı ve takıldı");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Çerçeve satın alınamadı"),
    onSettled: () => Promise.all([queryClient.invalidateQueries({ queryKey: ["wallet"] }), refresh()]),
  });

  const save = useMutation({
    mutationFn: () =>
      updateProfile(me.id, {
        display_name: displayName.trim(),
        username,
        bio: bio.trim(),
        platform: platform || null,
        favorite_games: games,
      }),
    onSuccess: async () => {
      toast.success("Profilin kaydedildi");
      await refresh();
      await navigate({ to: "/u/$username", params: { username } });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Profil kaydedilemedi"),
  });

  const usernameOk = isValidUsername(username);
  const canSave = usernameOk && displayName.trim().length > 0 && !save.isPending;

  function toggleGame(game: string) {
    setGames((current) =>
      current.includes(game)
        ? current.filter((g) => g !== game)
        : current.length >= MAX_GAMES
          ? current
          : [...current, game],
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Profili düzenle</h1>
        <p className="mt-1 text-sm text-muted-foreground">Diğer oyuncular seni böyle görecek.</p>
      </div>

      <form
        className="panel space-y-6 p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSave) save.mutate();
        }}
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          <UserAvatar
            person={{ display_name: displayName, username, avatar_url: avatar, avatar_frame: frame }}
            className="size-20 text-2xl"
          />
          <div className="min-w-0">
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Profil resmi yükle"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload.mutate(file);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="rounded-full"
              disabled={upload.isPending}
              onClick={() => fileInput.current?.click()}
            >
              {upload.isPending ? <Loader2 className="animate-spin" /> : <Camera />} Resmi değiştir
            </Button>
            <p className="mt-1.5 text-xs text-muted-foreground">En fazla 5 MB, kare görseller en iyi sonucu verir.</p>
          </div>
        </div>

        <div id="arka-plan" className="scroll-mt-20 space-y-2">
          <p className="text-sm font-medium">Profil arka planı</p>
          <div className="relative h-28 overflow-hidden rounded-xl border border-border bg-ember-gradient sm:h-36">
            {coverUrl ? <img src={coverUrl} alt="" className="absolute inset-0 size-full object-cover" /> : null}
          </div>
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Profil arka planı yükle"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) changeCover.mutate(file);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="rounded-full"
              disabled={changeCover.isPending}
              onClick={() => coverInput.current?.click()}
            >
              {changeCover.isPending ? <Loader2 className="animate-spin" /> : <ImagePlus />}
              {cover ? "Arka planı değiştir" : "Arka plan ekle"}
            </Button>
            {cover ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-full text-destructive hover:text-destructive"
                disabled={changeCover.isPending}
                onClick={() => changeCover.mutate(null)}
              >
                <Trash2 /> Kaldır
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">En fazla 5 MB, yatay görseller en iyi sonucu verir.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="display-name">Görünen ad</Label>
            <Input
              id="display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={40}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="username">Kullanıcı adı</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                @
              </span>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                className="pl-7"
                aria-describedby="username-hint"
                aria-invalid={!usernameOk}
                autoCapitalize="none"
                autoComplete="off"
                required
              />
            </div>
            <p id="username-hint" className={cn("text-xs", usernameOk ? "text-muted-foreground" : "text-destructive")}>
              3-20 karakter: küçük harf, rakam ve alt çizgi.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="bio">Hakkında</Label>
            <span className="text-xs tabular-nums text-muted-foreground">{bio.length}/280</span>
          </div>
          <Textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={280}
            rows={3}
            placeholder="Ana rolün, oyun tarzın, ne zaman oynadığın…"
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Platform</legend>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((p) => {
              const active = platform === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPlatform(active ? "" : p)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-transparent bg-ember-gradient text-primary-foreground"
                      : "border-border bg-secondary/60 text-muted-foreground hover:border-primary/60 hover:text-foreground",
                  )}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="flex w-full items-center justify-between text-sm font-medium">
            Favori oyunlar
            <span className="text-xs font-normal tabular-nums text-muted-foreground">
              {games.length}/{MAX_GAMES}
            </span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {GAMES.filter((g) => g !== "Diğer").map((g) => {
              const active = games.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={active}
                  disabled={!active && games.length >= MAX_GAMES}
                  onClick={() => toggleGame(g)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40",
                    active
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-secondary/60 text-muted-foreground hover:border-primary/60 hover:text-foreground",
                  )}
                >
                  {active ? <Check className="size-3.5" /> : null}
                  {g}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset id="cerceveler" className="scroll-mt-20 space-y-2">
          <legend className="flex w-full items-center justify-between text-sm font-medium">
            Çerçeve mağazası
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
              <Coins className="size-3.5" /> {balance} jeton
            </span>
          </legend>
          <p className="text-xs text-muted-foreground">
            Çerçeveleri jetonla satın al. Gönderi, yorum, beğeni ve takipçi kazandıkça jetonun artar.
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            <button
              type="button"
              aria-pressed={frame === null}
              disabled={equip.isPending}
              onClick={() => {
                setPicked(null);
                if (frame !== null) equip.mutate(null);
              }}
              className={cn(
                "flex flex-col items-center gap-3 rounded-xl border px-2 pb-2.5 pt-5 text-xs font-semibold transition-colors",
                frame === null
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-secondary/60 text-muted-foreground hover:border-primary/60 hover:text-foreground",
              )}
            >
              <UserAvatar
                person={{ display_name: displayName, username, avatar_url: avatar }}
                className="size-12 ring-0"
              />
              <span className="mt-1.5">Çerçevesiz</span>
            </button>
            {FRAMES.map((f) => {
              const active = frame === f.id;
              const isOwned = owned.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  disabled={equip.isPending || buy.isPending}
                  onClick={() => {
                    if (!isOwned) setPicked(f.id);
                    else {
                      setPicked(null);
                      if (!active) equip.mutate(f.id);
                    }
                  }}
                  className={cn(
                    "flex min-w-0 flex-col items-center gap-3 rounded-xl border px-2 pb-2.5 pt-5 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary/15 text-primary"
                      : picked === f.id
                        ? "border-primary/70 bg-secondary text-foreground"
                        : "border-border bg-secondary/60 text-muted-foreground hover:border-primary/60 hover:text-foreground",
                  )}
                >
                  <UserAvatar
                    person={{ display_name: displayName, username, avatar_url: avatar, avatar_frame: f.id }}
                    className={cn("size-12 ring-0", !isOwned && "opacity-70")}
                  />
                  <span className="mt-1.5 max-w-full truncate">{f.name}</span>
                  <span className="-mt-2.5 inline-flex items-center gap-1 text-[11px] font-normal tabular-nums">
                    {active ? (
                      "Takılı"
                    ) : isOwned ? (
                      <>
                        <Check className="size-3" /> Sende
                      </>
                    ) : (
                      <>
                        <Coins className="size-3" /> {f.price}
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          {pickedFrame ? (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-primary/50 bg-primary/10 p-3">
              <p className="min-w-0 text-sm">
                <span className="font-semibold">{pickedFrame.name}</span>{" "}
                <span className="text-muted-foreground">
                  {canAfford(pickedFrame, balance)
                    ? `· ${pickedFrame.price} jeton`
                    : `· ${pickedFrame.price - balance} jeton daha gerekli`}
                </span>
              </p>
              <Button
                type="button"
                size="sm"
                className="rounded-full font-bold"
                disabled={!canAfford(pickedFrame, balance) || buy.isPending}
                onClick={() => buy.mutate(pickedFrame.id)}
              >
                {buy.isPending ? <Loader2 className="animate-spin" /> : <Coins />} Satın al
              </Button>
            </div>
          ) : null}
        </fieldset>

        <Button type="submit" disabled={!canSave} className="w-full rounded-full bg-ember-gradient font-bold shadow-glow">
          {save.isPending ? <Loader2 className="animate-spin" /> : null}
          Kaydet
        </Button>
      </form>
    </div>
  );
}
