import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, Check, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { AvatarPicker } from "@/components/mc/avatar-picker";
import { OwnedItems } from "@/components/mc/owned-items";
import { ProfileBackgroundPicker } from "@/components/mc/profile-background-picker";
import { UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateProfile, uploadImage } from "@/lib/data";
import { PLAYER_AVATARS } from "@/lib/player-avatars";
import { isValidUsername, normalizeUsername } from "@/lib/format";
import { GAMES, PLATFORMS } from "@/lib/games";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/profil-duzenle")({
  head: () => ({
    meta: [
      { title: "Profili düzenle — MarkChat" },
      { name: "description", content: "Profil resmini, arka planını, adını ve hakkında yazını düzenle." },
      { property: "og:title", content: "Profili düzenle — MarkChat" },
      { property: "og:description", content: "Profil resmini, arka planını, adını ve hakkında yazını düzenle." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EditProfilePage,
});

const MAX_GAMES = 6;

function EditProfilePage() {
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
  const frame = me.avatar_frame;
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

  const pickPreset = useMutation({
    mutationFn: async (path: string) => {
      await updateProfile(me.id, { avatar_url: path });
      return path;
    },
    onSuccess: (path) => {
      setAvatar(path);
      toast.success("Profil resmin güncellendi");
      return refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Resim kaydedilemedi"),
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
        <h1 id="profil-baslik" className="text-3xl font-bold">Profili düzenle</h1>
        <p className="mt-1 text-sm text-muted-foreground">Profil resmin, arka planın ve oyuncu bilgilerin.</p>
      </div>

      <form
        aria-labelledby="profil-baslik"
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
            </Button>{" "}
            <AvatarPicker current={avatar} disabled={pickPreset.isPending || upload.isPending} onPick={(path) => pickPreset.mutate(path)} />
            <p className="mt-1.5 text-xs text-muted-foreground">En fazla 5 MB, kare görseller en iyi sonucu verir.</p>
          </div>
        </div>

        <section aria-label="Önerilen oyuncu resimleri" className="space-y-3">
          <h2 className="text-sm font-bold">{me.username.startsWith("oyuncu_") ? "Profilin için bir oyuncu seç" : "Önerilen oyuncu resimleri"}</h2>
          <p className="text-xs text-muted-foreground">Beş hazır oyuncudan birini seçebilir veya kendi resmini yükleyebilirsin.</p>
          <div className="grid grid-cols-5 gap-2">
            {PLAYER_AVATARS.map((picture) => <button key={picture.ref} type="button" aria-label={picture.name} aria-pressed={avatar === picture.ref} disabled={pickPreset.isPending || upload.isPending} onClick={() => pickPreset.mutate(picture.ref)} className={cn("aspect-square overflow-hidden rounded-full border-2 bg-secondary disabled:opacity-50", avatar === picture.ref ? "border-primary" : "border-transparent")}><img src={picture.url} alt="" width={320} height={320} loading="lazy" className="size-full object-cover" /></button>)}
          </div>
        </section>

        <OwnedItems />

        <div id="arka-plan" className="scroll-mt-20 space-y-6">
          <ProfileBackgroundPicker userId={me.id} field="cover_url" current={me.cover_url} title="Profil arka planı" description="Profil fotoğrafının arkasında görünen kapak. Hazır oyun dünyalarından birini seç veya kendi resmini yükle." />
          <ProfileBackgroundPicker userId={me.id} field="about_background_url" current={me.about_background_url} title="Hakkında arka planı" description="Hakkında bölümüne ayrı bir resim seç. Bu seçim profil kapağını değiştirmez." />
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
                      ? "border-transparent bg-primary text-primary-foreground"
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

        <Button type="submit" disabled={!canSave} className="w-full rounded-full bg-primary font-bold shadow-glow">
          {save.isPending ? <Loader2 className="animate-spin" /> : null}
          Kaydet
        </Button>
      </form>
    </div>
  );
}
