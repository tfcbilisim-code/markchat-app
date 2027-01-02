import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, FileText, Loader2, Mail, MessageCircle, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount } from "@/lib/account.functions";
import {
  accountQuery,
  changeEmail,
  changePassword,
  notificationSettingsQuery,
  saveNotificationSettings,
  type NotificationSettings,
} from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_NOTIFICATION_SETTINGS } from "@/lib/notifications";
import { SUPPORT_ACCOUNT, SUPPORT_EMAIL } from "@/lib/support";

import { AgreementText } from "./user-agreement";
import { useMe } from "./use-me";

const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);


/** The user agreement, folded away until opened. */
function Agreement() {
  const { locale } = useI18n();
  return (
    <section id="sozlesme" aria-labelledby="sozlesme-baslik" className="panel scroll-mt-20 p-0">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2.5">
            <FileText className="size-5 text-primary" aria-hidden="true" />
            <h2 id="sozlesme-baslik" className="text-xl font-bold">Kullanıcı Sözleşmesi</h2>
          </span>
          <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden="true" />
        </summary>
        <AgreementText locale={locale} className="max-h-[60dvh] overflow-y-auto border-t border-border px-5 py-5 text-muted-foreground sm:px-6" />
      </details>
    </section>
  );
}

function Notifications() {
  const me = useMe();
  const queryClient = useQueryClient();
  const options = notificationSettingsQuery(me.id);
  const { data: settings = DEFAULT_NOTIFICATION_SETTINGS, isPending } = useQuery(options);
  const save = useMutation({
    mutationFn: (next: NotificationSettings) => saveNotificationSettings(me.id, next),
    onMutate: (next) => queryClient.setQueryData(options.queryKey, next),
    onError: (error) => {
      toast.error(message(error, "Ayar kaydedilemedi"));
      return queryClient.invalidateQueries({ queryKey: options.queryKey });
    },
  });
  const rows = [
    { key: "message_alerts", label: "Yeni mesaj uyarısı", hint: "Uygulama açıkken yeni mesaj gelince ekranda uyarı çıkar." },
    { key: "message_sound", label: "Uyarı sesi", hint: "Yeni mesaj uyarısıyla birlikte kısa bir ses çalar." },
  ] as const;
  return (
    <section id="bildirimler" aria-labelledby="bildirimler-baslik" className="panel scroll-mt-20 space-y-4 p-5 sm:p-6">
      <h2 id="bildirimler-baslik" className="text-xl font-bold">Bildirim ayarları</h2>
      {rows.map(({ key, label, hint }) => (
        <div key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="min-w-0">
            <Label htmlFor={key}>{label}</Label>
            <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
          </div>
          <Switch
            id={key}
            checked={settings[key]}
            disabled={isPending || (key === "message_sound" && !settings.message_alerts)}
            onCheckedChange={(checked) => save.mutate({ ...settings, [key]: checked })}
          />
        </div>
      ))}
    </section>
  );
}

function Account() {
  const queryClient = useQueryClient();
  const { data: account } = useQuery(accountQuery);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");

  const emailChange = useMutation({
    mutationFn: () => changeEmail(email.trim()),
    onSuccess: () => {
      toast.success("Onay bağlantısı gönderildi; e-postan bağlantıyı açınca değişir");
      setEmail("");
      return queryClient.invalidateQueries({ queryKey: accountQuery.queryKey });
    },
    onError: (error) => toast.error(message(error, "E-posta değiştirilemedi")),
  });
  const passwordChange = useMutation({
    mutationFn: () => changePassword(password),
    onSuccess: () => {
      toast.success("Şifren güncellendi");
      setPassword("");
      setRepeat("");
    },
    onError: (error) => toast.error(message(error, "Şifre değiştirilemedi")),
  });

  const passwordProblem =
    password.length > 0 && password.length < 8
      ? "Şifre en az 8 karakter olmalı"
      : repeat.length > 0 && repeat !== password
        ? "Şifreler aynı değil"
        : null;

  function submitEmail(event: FormEvent) {
    event.preventDefault();
    if (email.trim() && !emailChange.isPending) emailChange.mutate();
  }
  function submitPassword(event: FormEvent) {
    event.preventDefault();
    if (password.length >= 8 && repeat === password && !passwordChange.isPending) passwordChange.mutate();
  }

  return (
    <section id="hesap" aria-labelledby="hesap-baslik" className="panel scroll-mt-20 space-y-6 p-5 sm:p-6">
      <h2 id="hesap-baslik" className="text-xl font-bold">Hesap</h2>

      <form className="space-y-2" onSubmit={submitEmail}>
        <h3 className="font-semibold">E-postayı değiştir</h3>
        <p className="break-all text-sm text-muted-foreground">
          Şu anki e-posta: <span className="text-foreground">{account?.email ?? "—"}</span>
        </p>
        {account?.pendingEmail ? (
          <p className="break-all text-xs text-primary">Onay bekleyen yeni e-posta: {account.pendingEmail}</p>
        ) : null}
        <Label htmlFor="new-email">Yeni e-posta</Label>
        <Input id="new-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" variant="secondary" className="rounded-full" disabled={!email.trim() || emailChange.isPending}>
          {emailChange.isPending ? <Loader2 className="animate-spin" /> : null} E-postayı değiştir
        </Button>
      </form>

      <form className="space-y-2 border-t border-border pt-5" onSubmit={submitPassword}>
        <h3 className="font-semibold">Şifreyi değiştir</h3>
        <p className="text-xs text-muted-foreground">Belirlediğin şifreyle giriş ekranında e-posta ve şifreyle de girebilirsin.</p>
        <Label htmlFor="new-password">Yeni şifre</Label>
        <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
        <Label htmlFor="repeat-password">Yeni şifre (tekrar)</Label>
        <Input id="repeat-password" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required aria-invalid={passwordProblem !== null} />
        {passwordProblem ? <p role="alert" className="text-xs text-destructive">{passwordProblem}</p> : null}
        <Button type="submit" variant="secondary" className="rounded-full" disabled={password.length < 8 || repeat !== password || passwordChange.isPending}>
          {passwordChange.isPending ? <Loader2 className="animate-spin" /> : null} Şifreyi değiştir
        </Button>
      </form>
    </section>
  );
}

function Support() {
  return (
    <section id="destek" aria-labelledby="destek-baslik" className="panel scroll-mt-20 space-y-3 p-5 sm:p-6">
      <h2 id="destek-baslik" className="text-xl font-bold">Destek hattı</h2>
      <p className="text-sm text-muted-foreground">Bir sorun mu yaşıyorsun ya da önerin mi var? Bize yaz, yardımcı olalım.</p>
      {SUPPORT_EMAIL ? (
        <Button asChild variant="secondary" className="max-w-full rounded-full">
          <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("MarkChat destek")}`}>
            <Mail /> <span className="truncate">{SUPPORT_EMAIL}</span>
          </a>
        </Button>
      ) : (
        <Button asChild variant="secondary" className="rounded-full">
          <Link to="/u/$username" params={{ username: SUPPORT_ACCOUNT }} search={{}}>
            <MessageCircle /> Resmi MarkChat hesabına yaz
          </Link>
        </Button>
      )}
    </section>
  );
}

function DeleteAccount() {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const remove = useServerFn(deleteMyAccount);
  const [confirm, setConfirm] = useState("");
  const erase = useMutation({
    mutationFn: () => remove(),
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut({ scope: "local" });
      toast.success("Hesabın silindi");
      await navigate({ to: "/auth", replace: true });
    },
    onError: () => toast.error("Hesap silinemedi. Lütfen tekrar dene."),
  });
  return (
    <section id="hesabi-sil" aria-labelledby="sil-baslik" className="panel scroll-mt-20 space-y-3 border-destructive/40 p-5 sm:p-6">
      <h2 id="sil-baslik" className="text-xl font-bold">Hesabı sil</h2>
      <p className="text-sm text-muted-foreground">
        Profilin, gönderilerin, mesajların, jetonların, satın aldıkların ve kurduğun topluluklar kalıcı olarak silinir. Bu işlem geri alınamaz.
      </p>
      <AlertDialog onOpenChange={() => setConfirm("")}>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" className="rounded-full"><Trash2 /> Hesabımı sil</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hesabın kalıcı olarak silinsin mi?</AlertDialogTitle>
            <AlertDialogDescription>
              Onaylamak için kullanıcı adını yaz: <strong className="text-foreground">{me.username}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="delete-confirm">Kullanıcı adın</Label>
            <Input id="delete-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" autoCapitalize="none" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={erase.isPending}>Vazgeç</AlertDialogCancel>
            <Button variant="destructive" disabled={confirm.trim() !== me.username || erase.isPending} onClick={() => erase.mutate()}>
              {erase.isPending ? <Loader2 className="animate-spin" /> : null} Kalıcı olarak sil
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

export function AccountSettings() {
  return (
    <>
      <Agreement />
      <Notifications />
      <Account />
      <Support />
      <DeleteAccount />
    </>
  );
}
