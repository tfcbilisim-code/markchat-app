import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import logo from "@/assets/brand/markchat-logo-2.png.asset.json";
import { ApkDownload } from "@/components/mc/apk-download";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { signInWithEmail, signUpWithEmail } from "@/lib/data";
import { rememberInvite } from "@/lib/invites";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { davet?: string } =>
    typeof search["davet"] === "string" ? { davet: search["davet"] } : {},
  head: () => ({
    meta: [
      { title: "Giriş yap — MarkChat" },
      { name: "description", content: "MarkChat'e giriş yap veya saniyeler içinde hesabını oluştur." },
      { property: "og:title", content: "Giriş yap — MarkChat" },
      { property: "og:description", content: "MarkChat'e giriş yap veya saniyeler içinde hesabını oluştur." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Provider = "google";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" style={{ width: 18, height: 18 }}>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<Provider | "password" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const { davet } = Route.useSearch();

  // The provider redirect drops the query, so keep the invite code until sign-in finishes.
  useEffect(() => {
    if (davet) rememberInvite(davet.toLowerCase());
  }, [davet]);

  // Already signed in (or just returned from the provider): go straight to the feed.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/akis", replace: true });
    });
  }, [navigate]);

  async function signIn(provider: Provider) {
    setPending(provider);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setPending(null);
      toast.error("Giriş yapılamadı. Lütfen tekrar dene.");
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/akis", replace: true });
  }

  async function submitEmail(event: FormEvent) {
    event.preventDefault();
    if (pending !== null) return;
    setPending("password");
    try {
      const { data, error } = mode === "signup"
        ? await signUpWithEmail(email, password, window.location.origin)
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

  return (
    <div className="relative isolate flex min-h-screen ambient-bg items-center justify-center overflow-hidden px-4 py-10">
      <main className="panel relative w-full max-w-md overflow-hidden p-7 sm:p-9">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-ember-gradient" />
        <img src={logo.url} alt="MarkChat" width={112} height={112} fetchPriority="high" className="size-28 rounded-3xl" />
        <h1 className="mt-6 text-3xl font-bold">Lobiye hoş geldin</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Google ile devam et veya e-postanla giriş yap ya da hesap oluştur.
        </p>
        <div className="mt-7 space-y-3">
          <Button
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => void signIn("google")}
            className="h-11 w-full rounded-full text-sm font-medium"
            style={{
              backgroundColor: "#131314",
              borderColor: "#8E918F",
              color: "#E3E3E3",
              paddingLeft: 12,
              paddingRight: 12,
              gap: 10,
            }}
          >
            {pending === "google" ? <Loader2 className="animate-spin" /> : <GoogleLogo />}
            Google ile devam et
          </Button>
        </div>
        <form className="mt-6 space-y-3 border-t border-border pt-6" onSubmit={(event) => void submitEmail(event)}>
          <div className="grid grid-cols-2 gap-2" aria-label="Hesap işlemi">
            <Button type="button" variant={mode === "login" ? "secondary" : "outline"} aria-pressed={mode === "login"} disabled={pending !== null} onClick={() => setMode("login")}>Giriş yap</Button>
            <Button type="button" variant={mode === "signup" ? "secondary" : "outline"} aria-pressed={mode === "signup"} disabled={pending !== null} onClick={() => setMode("signup")}>Hesap oluştur</Button>
          </div>
          <h2 className="text-sm font-semibold">{mode === "signup" ? "E-postayla hesap oluştur" : "E-posta ve şifreyle giriş"}</h2>
          <div className="space-y-1.5">
            <Label htmlFor="email">E-posta</Label>
            <Input id="email" type="email" autoComplete="email" disabled={pending !== null} value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Şifre</Label>
            <Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 6 : undefined} disabled={pending !== null} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" variant="secondary" disabled={pending !== null} className="h-11 w-full rounded-full">
            {pending === "password" ? <Loader2 className="animate-spin" /> : null} {mode === "signup" ? "Kayıt ol" : "E-postayla giriş yap"}
          </Button>
          <p className="text-xs text-muted-foreground">{mode === "signup" ? "En az 6 karakterli bir şifre belirle. E-posta onayı veya onay kodu istenmez; hesabınla hemen giriş yaparsın." : "E-postan ve şifrenle giriş yap. İlk kez geliyorsan Hesap oluştur'u seç."}</p>
        </form>
        <p className="mt-7 text-xs leading-relaxed text-muted-foreground">
          MarkChat'te yalnızca gerçek oyuncular var. Paylaşımların ve profilin giriş yapmış üyelere görünür;
          özel mesajlarını yalnızca sen ve yazıştığın kişi görür.
        </p>
        <ApkDownload />
      </main>
    </div>
  );
}
