import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, Loader2, LockKeyhole, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import welcome from "@/assets/intro/markchat-auth-games.png.asset.json";
import authLogo from "@/assets/brand/markchat-auth-logo.png.asset.json";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { requestPasswordReset, signInWithEmail, signUpWithEmail, usernameAvailable } from "@/lib/data";
import { isValidUsername, normalizeUsername } from "@/lib/format";
import { enterGuestMode, exitGuestMode } from "@/lib/guest-access";
import { rememberInvite } from "@/lib/invites";
import { PLAYER_AVATARS } from "@/lib/player-avatars";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { davet?: string } =>
    typeof search["davet"] === "string" ? { davet: search["davet"] } : {},
  head: () => ({
    meta: [
      { title: "Giriş yap — MarkChat" },
      { name: "description", content: "MarkChat'e giriş yap, saniyeler içinde hesabını oluştur veya misafir olarak göz at." },
      { property: "og:title", content: "Giriş yap — MarkChat" },
      { property: "og:description", content: "MarkChat'e giriş yap, saniyeler içinde hesabını oluştur veya misafir olarak göz at." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const [formOpen, setFormOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState<"password" | "reset" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState<string>(PLAYER_AVATARS[0].ref);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const { davet } = Route.useSearch();

  useEffect(() => {
    if (davet) rememberInvite(davet.toLowerCase());
  }, [davet]);

  // Already signed in: go straight to the feed.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/akis", replace: true });
    });
  }, [navigate]);

  async function enterAsGuest() {
    if (pending !== null) return;
    enterGuestMode();
    queryClient.removeQueries({ queryKey: ["me"] });
    await navigate({ to: "/akis", search: { tab: "all", game: "" }, replace: true });
  }

  async function submitEmail(event: FormEvent) {
    event.preventDefault();
    if (pending !== null) return;
    if (mode === "signup" && !isValidUsername(username)) {
      toast.error("Kullanıcı adı 3-20 karakter olmalı; yalnızca küçük harf, rakam ve alt çizgi.");
      return;
    }
    setPending("password");
    try {
      if (mode === "signup" && !(await usernameAvailable(username))) {
        toast.error("Bu kullanıcı adı alınmış. Başka bir tane dene.");
        return;
      }
      const { data, error } = mode === "signup"
        ? await signUpWithEmail(email, password, window.location.origin, { username, avatar })
        : await signInWithEmail(email, password);
      if (error) {
        toast.error(error.code === "user_banned"
          ? "Hesabın askıya alındı."
          : mode === "signup"
          ? "Hesap oluşturulamadı. E-postanı ve şifreni kontrol et; mevcut hesabın varsa giriş yap."
          : "E-posta ya da şifre hatalı");
        return;
      }
      if (!data.session) {
        toast.error("Oturum açılamadı. Lütfen tekrar giriş yapmayı dene.");
        return;
      }
      exitGuestMode();
      queryClient.removeQueries({ queryKey: ["me"] });
      if (mode === "signup") toast.success("Hesabın oluşturuldu. MarkChat'e hoş geldin!");
      await navigate({ to: "/akis", search: { tab: "all", game: "" }, replace: true });
    } catch {
      toast.error("Bağlantı kurulamadı. Lütfen tekrar dene.");
    } finally {
      setPending(null);
    }
  }

  async function forgotPassword() {
    if (pending !== null) return;
    if (!email.trim()) {
      toast.error("Önce e-posta adresini yaz, sonra Şifremi unuttum'a dokun.");
      return;
    }
    setPending("reset");
    try {
      const { error } = await requestPasswordReset(email, window.location.origin);
      if (error) toast.error("Bağlantı gönderilemedi. Biraz sonra tekrar dene.");
      else toast.success("Bu e-postayla bir hesap varsa şifre yenileme bağlantısı gönderildi. Gelen kutunu kontrol et.");
    } catch {
      toast.error("Bağlantı kurulamadı. Lütfen tekrar dene.");
    } finally {
      setPending(null);
    }
  }

  const busy = pending !== null;
  return (
    <div className="auth-welcome relative min-h-dvh bg-background text-foreground">
      {!formOpen ? (
        <main className="auth-entry mx-auto flex min-h-dvh w-full max-w-[440px] flex-col items-center px-6">
          <div className="flex w-full flex-1 flex-col items-center justify-center gap-6 py-10">
            <img src={authLogo.url} alt="MARK CHAT · ROOMS · GAMES · CHAT" width={684} height={242}
              className="h-auto w-[230px] max-w-[75%] object-contain" />
            <img src={welcome.url} alt="MarkChat oyun dünyası" width={639} height={474}
              fetchPriority="high" className="h-auto w-[310px] max-w-full object-contain" />
            <p className="max-w-[280px] text-center text-sm leading-6 text-muted-foreground">{t("Oyuncuların buluşma noktası.")}</p>
          </div>
          <div className="w-full space-y-3 pb-8">
            <Button disabled={busy} className="auth-action h-14 w-full text-base font-bold"
              onClick={() => { setMode("login"); setFormOpen(true); }}>{t("Giriş yap")}</Button>
            <Button variant="outline" disabled={busy} className="auth-action h-14 w-full bg-secondary/40 text-base font-bold"
              onClick={() => { setMode("signup"); setFormOpen(true); }}>{t("Hesap oluştur")}</Button>
            <Button variant="ghost" disabled={busy} className="h-11 w-full text-sm text-muted-foreground"
              onClick={() => void enterAsGuest()}>{t("Misafir olarak devam et")}</Button>
          </div>
        </main>
      ) : (
        <main className="auth-form mx-auto min-h-dvh w-full max-w-[440px] px-6 pb-8 pt-6">
          <Button type="button" variant="ghost" size="icon" aria-label="Geri" className="-ml-2 mb-6" onClick={() => setFormOpen(false)}><ArrowLeft className="size-6" /></Button>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">{t(mode === "signup" ? "MarkChat'e katıl 🎮" : "Tekrar hoş geldin 👋")}</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{t(mode === "signup" ? "Birkaç saniyede hesabını oluştur." : "MarkChat'e giriş yap, takılmaya devam et.")}</p>
        <form className="mt-8 space-y-5" onSubmit={(event) => void submitEmail(event)}>
          {mode === "signup" ? (
            <>
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium">Profil resmini seç</legend>
                <div className="grid grid-cols-4 gap-4">
                  {PLAYER_AVATARS.map((item) => (
                    <button
                      key={item.ref}
                      type="button"
                      aria-label={item.name}
                      aria-pressed={avatar === item.ref}
                      disabled={busy}
                      onClick={() => setAvatar(item.ref)}
                      className={cn("aspect-square overflow-hidden rounded-full border-2 outline-hidden focus-visible:ring-2 focus-visible:ring-ring", avatar === item.ref ? "border-primary" : "border-transparent opacity-70")}
                    >
                      <img src={item.url} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Sonradan profil ayarlarından kendi fotoğrafını yükleyebilirsin.</p>
              </fieldset>
              <div className="space-y-1.5">
                <Label htmlFor="username">Kullanıcı adı</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">@</span>
                  <Input id="username" autoComplete="username" className="pl-7" maxLength={20} disabled={busy} value={username} onChange={(e) => setUsername(normalizeUsername(e.target.value))} required />
                </div>
                <p className="text-xs text-muted-foreground">Herkes seni bu adla görür. 3-20 karakter: küçük harf, rakam ve alt çizgi.</p>
              </div>

            </>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="email">E-posta</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input id="email" type="email" autoComplete="email" placeholder="E-posta adresin" className="pl-12" disabled={busy} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Şifre</Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input id="password" type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder={mode === "signup" ? "En az 6 karakter" : "Şifren"} className="pl-12 pr-12" minLength={mode === "signup" ? 6 : undefined} disabled={busy} value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"} onClick={() => setShowPassword(!showPassword)} className="absolute right-0 top-0 flex h-full w-12 items-center justify-center text-muted-foreground">{showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button>
            </div>
            {mode === "login" ? (
              <button type="button" disabled={busy} onClick={() => void forgotPassword()} className="text-xs font-semibold text-primary outline-hidden hover:underline focus-visible:underline disabled:opacity-60">
                {pending === "reset" ? "Gönderiliyor…" : "Şifremi unuttum"}
              </button>
            ) : null}
          </div>
          <Button type="submit" disabled={busy} className="auth-action h-14 w-full text-base font-bold">
            {pending === "password" ? <Loader2 className="animate-spin" /> : null} {mode === "signup" ? "Hesap oluştur" : "Giriş yap"}
          </Button>
          <p className="text-xs text-muted-foreground">{mode === "signup" ? "En az 6 karakterli bir şifre belirle. E-posta onayı istenmez; hesabınla hemen giriş yaparsın." : "İlk kez geliyorsan Hesap oluştur'u seç."}</p>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {t(mode === "signup" ? "Zaten hesabın var mı?" : "Hesabın yok mu?")} {" "}
          <button type="button" disabled={busy} className="font-bold text-primary" onClick={() => setMode(mode === "signup" ? "login" : "signup")}>{t(mode === "signup" ? "Giriş yap" : "Hesap oluştur")}</button>
        </p>
        </main>
      )}
    </div>
  );
}
