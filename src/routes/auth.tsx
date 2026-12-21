import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import welcome from "@/assets/intro/mushroom-welcome.webp.asset.json";
import { LanguagePicker } from "@/components/mc/language-picker";
import { useI18n } from "@/lib/i18n";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { requestPasswordReset, signInAsGuest, signInWithEmail, signUpWithEmail, usernameAvailable } from "@/lib/data";
import { isValidUsername, normalizeUsername } from "@/lib/format";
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
  const { t } = useI18n();
  const [formOpen, setFormOpen] = useState(false);
  const [pending, setPending] = useState<"guest" | "password" | "reset" | null>(null);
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
    setPending("guest");
    try {
      const { data, error } = await signInAsGuest();
      if (error || !data.session) {
        toast.error("Misafir girişi yapılamadı. Lütfen tekrar dene.");
        return;
      }
      await navigate({ to: "/akis", replace: true });
    } catch {
      toast.error("Bağlantı kurulamadı. Lütfen tekrar dene.");
    } finally {
      setPending(null);
    }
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
      if (mode === "signup") toast.success("Hesabın oluşturuldu. MarkChat'e hoş geldin!");
      await navigate({ to: "/akis", replace: true });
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
      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10"><LanguagePicker /></div>
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center">
        <img src={welcome.url} alt="MARK CHAT · ROOMS · GAMES · CHAT" width={710} height={760}
          fetchPriority="high" className="auth-welcome-art w-full object-contain" />
        <div className="auth-welcome-create text-center">
          <p className="text-base font-semibold sm:text-lg">{t("Henüz Hesabın Yoksa")}</p>
          <Button className="mt-3 h-auto px-3 py-1 text-2xl font-bold sm:text-3xl" disabled={busy}
            onClick={() => { setMode("signup"); setFormOpen(true); }}>{t("Hesap oluştur")}</Button>
        </div>
        <div className="auth-welcome-actions grid w-full grid-cols-[2.25fr_1fr] gap-4">
          <Button variant="secondary" disabled={busy} className="h-16 text-2xl font-semibold shadow-tile"
            onClick={() => { setMode("login"); setFormOpen(true); }}>{t("Giriş yap")}</Button>
          <Button variant="secondary" disabled={busy} className="h-16 text-2xl font-semibold shadow-tile"
            onClick={() => void enterAsGuest()}>{pending === "guest" ? <Loader2 className="animate-spin" /> : null}{t("Misafir")}</Button>
        </div>
      </main>
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl">
          <DialogTitle>{t(mode === "signup" ? "Hesap oluştur" : "Giriş yap")}</DialogTitle>
          <DialogDescription>{t("E-postanla giriş yap, hesap oluştur ya da hesap açmadan misafir olarak göz at.")}</DialogDescription>
        <form className="mt-6 space-y-3" onSubmit={(event) => void submitEmail(event)}>
          <div className="grid grid-cols-2 gap-2" aria-label="Hesap işlemi">
            <Button type="button" variant={mode === "login" ? "secondary" : "outline"} aria-pressed={mode === "login"} disabled={busy} onClick={() => setMode("login")}>Giriş yap</Button>
            <Button type="button" variant={mode === "signup" ? "secondary" : "outline"} aria-pressed={mode === "signup"} disabled={busy} onClick={() => setMode("signup")}>Hesap oluştur</Button>
          </div>
          {mode === "signup" ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="username">Kullanıcı adı</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">@</span>
                  <Input id="username" autoComplete="username" className="pl-7" maxLength={20} disabled={busy} value={username} onChange={(e) => setUsername(normalizeUsername(e.target.value))} required />
                </div>
                <p className="text-xs text-muted-foreground">Herkes seni bu adla görür. 3-20 karakter: küçük harf, rakam ve alt çizgi.</p>
              </div>
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium">Profil resmini seç</legend>
                <div className="grid grid-cols-5 gap-2">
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
            </>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="email">E-posta</Label>
            <Input id="email" type="email" autoComplete="email" disabled={busy} value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Şifre</Label>
            <Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 6 : undefined} disabled={busy} value={password} onChange={(e) => setPassword(e.target.value)} required />
            {mode === "login" ? (
              <button type="button" disabled={busy} onClick={() => void forgotPassword()} className="text-xs font-semibold text-primary outline-hidden hover:underline focus-visible:underline disabled:opacity-60">
                {pending === "reset" ? "Gönderiliyor…" : "Şifremi unuttum"}
              </button>
            ) : null}
          </div>
          <Button type="submit" disabled={busy} className="h-11 w-full rounded-full font-bold">
            {pending === "password" ? <Loader2 className="animate-spin" /> : null} {mode === "signup" ? "Kayıt ol" : "E-postayla giriş yap"}
          </Button>
          <p className="text-xs text-muted-foreground">{mode === "signup" ? "En az 6 karakterli bir şifre belirle. E-posta onayı istenmez; hesabınla hemen giriş yaparsın." : "İlk kez geliyorsan Hesap oluştur'u seç."}</p>
        </form>
        <div className="mt-6 border-t border-border pt-6">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void enterAsGuest()} className="h-11 w-full rounded-full">
            {pending === "guest" ? <Loader2 className="animate-spin" /> : null} Misafir olarak devam et
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">Misafirler yalnızca gezebilir; paylaşmak, mesajlaşmak ve takip etmek için hesap gerekir.</p>
        </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
