import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { changePassword } from "@/lib/data";

export const Route = createFileRoute("/sifre-yenile")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Yeni şifre belirle — MarkChat" },
      { name: "description", content: "MarkChat hesabın için yeni bir şifre belirle." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "ok" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [saving, setSaving] = useState(false);

  // The link signs the visitor in; without that session there is nothing to change.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setReady(data.session ? "ok" : "invalid"));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (password !== again) {
      toast.error("Şifreler aynı değil.");
      return;
    }
    setSaving(true);
    try {
      await changePassword(password);
      toast.success("Şifren güncellendi.");
      await navigate({ to: "/akis", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Şifre değiştirilemedi");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen ambient-bg items-center justify-center px-4 py-10">
      <main className="panel w-full max-w-md p-7 sm:p-9">
        <h1 className="text-2xl font-bold">Yeni şifre belirle</h1>
        {ready === "checking" ? (
          <Loader2 className="mt-6 animate-spin text-muted-foreground" />
        ) : ready === "invalid" ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">Bu bağlantı geçersiz ya da süresi dolmuş. Giriş ekranından yeni bir bağlantı iste.</p>
            <Button asChild className="mt-6 h-11 w-full rounded-full font-bold"><Link to="/auth">Giriş ekranına dön</Link></Button>
          </>
        ) : (
          <form className="mt-6 space-y-3" onSubmit={(event) => void submit(event)}>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">Yeni şifre</Label>
              <Input id="new-password" type="password" autoComplete="new-password" minLength={6} disabled={saving} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password-again">Yeni şifre (tekrar)</Label>
              <Input id="new-password-again" type="password" autoComplete="new-password" minLength={6} disabled={saving} value={again} onChange={(e) => setAgain(e.target.value)} required />
            </div>
            <Button type="submit" disabled={saving} className="h-11 w-full rounded-full font-bold">
              {saving ? <Loader2 className="animate-spin" /> : null} Şifreyi kaydet
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
