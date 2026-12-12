import { useSyncExternalStore } from "react";
import { bubbleEnabled, setBubbleEnabled, subscribeBubble } from "@/lib/bubble";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, MessageCircle, Trash2 } from "lucide-react";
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
  displaySettingsQuery,
  saveDisplaySettings,
  changeEmail,
  changePassword,
  notificationSettingsQuery,
  saveNotificationSettings,
  type NotificationSettings,
} from "@/lib/data";
import { applyDisplay, DEFAULT_DISPLAY, SCALES, THEMES, type DisplaySettings } from "@/lib/display";
import { DEFAULT_NOTIFICATION_SETTINGS } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { SUPPORT_ACCOUNT, SUPPORT_EMAIL } from "@/lib/support";

import { useMe } from "./use-me";

const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

const CHOICE = "rounded-full border px-4 py-2 text-sm font-semibold transition-colors";
const CHOICE_ON = "border-primary bg-primary/15 text-primary";
const CHOICE_OFF = "border-border bg-secondary/60 text-muted-foreground hover:text-foreground";

function Display() {
  const me = useMe();
  const queryClient = useQueryClient();
  const options = displaySettingsQuery(me.id);
  const { data: display = DEFAULT_DISPLAY, isPending } = useQuery(options);
  const save = useMutation({
    mutationFn: (next: DisplaySettings) => saveDisplaySettings(me.id, next),
    onMutate: (next) => {
      queryClient.setQueryData(options.queryKey, next);
      applyDisplay(next);
    },
    onError: (error) => {
      toast.error(message(error, "Görünüm kaydedilemedi"));
      return queryClient.invalidateQueries({ queryKey: options.queryKey });
    },
  });
  const bubbleOn = useSyncExternalStore(subscribeBubble, bubbleEnabled, () => false);
  return (
    <section id="gorunum" aria-labelledby="gorunum-baslik" className="panel scroll-mt-20 space-y-5 p-5 sm:p-6">
      <h2 id="gorunum-baslik" className="text-xl font-bold">Görünüm</h2>
      <fieldset className="space-y-2" disabled={isPending}>
        <legend className="text-sm font-medium">Uygulama teması</legend>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <button key={t.id} type="button" aria-pressed={display.theme === t.id} onClick={() => save.mutate({ ...display, theme: t.id })} className={cn(CHOICE, display.theme === t.id ? CHOICE_ON : CHOICE_OFF)}>
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2" disabled={isPending}>
        <legend className="text-sm font-medium">Ekran boyutu</legend>
        <div className="flex flex-wrap gap-2">
          {SCALES.map((s) => (
            <button key={s.value} type="button" aria-pressed={display.ui_scale === s.value} onClick={() => save.mutate({ ...display, ui_scale: s.value })} className={cn(CHOICE, display.ui_scale === s.value ? CHOICE_ON : CHOICE_OFF)}>
              {s.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Yazıları ve düğmeleri birlikte büyütür ya da küçültür.</p>
      </fieldset>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <Label htmlFor="mesaj-baloncugu" className="min-w-0">
          <span className="block text-sm font-medium">Yüzen baloncuk</span>
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">Ekranın kenarında duran, sürükleyebildiğin mesaj ve ekran kaydı kısayolu. Bu cihaz için geçerlidir.</span>
        </Label>
        <Switch id="mesaj-baloncugu" checked={bubbleOn} onCheckedChange={setBubbleEnabled} />
      </div>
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
      <Display />
      <Notifications />
      <Account />
      <Support />
      <DeleteAccount />
    </>
  );
}
