import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, EyeOff, Gamepad2, MessageCircle, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { meQuery, saveActivitySettings, type ActivitySettings } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/aktiflik-durumum")({
  head: () => pageHead("Aktiflik Durumum", "Aktiflik ve oyun görünürlüğü ile mesaj okundu bilgisi ayarlarını yönet."),
  component: ActivityStatusPage,
});

function ActivityStatusPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const settings: ActivitySettings = {
    hide_activity: me.hide_activity,
    hide_profile_game: me.hide_profile_game,
    hide_read_receipts: me.hide_read_receipts,
    hide_last_played_game: me.hide_last_played_game,
    activity_visibility: me.activity_visibility as ActivitySettings["activity_visibility"],
  };

  const save = useMutation({
    mutationFn: (next: ActivitySettings) => saveActivitySettings(me.id, next),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Aktiflik ayarların kaydedildi");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Ayarlar kaydedilemedi"),
  });

  const rows = [
    { key: "hide_activity", label: "Profilimdeki aktifliği gizle", hint: "Çevrim içi veya çevrim dışı durumun profilinde gösterilmez.", icon: EyeOff },
    { key: "hide_profile_game", label: "Profilimdeki oyunu gizle", hint: "Profilindeki favori oyunlar bölümü diğer oyunculara gösterilmez.", icon: Gamepad2 },
    { key: "hide_read_receipts", label: "Mesaj görüldüsünü kapat", hint: "Sohbetlerde mesajları okuduğunda karşı tarafa okundu bilgisi gönderilmez.", icon: MessageCircle },
    { key: "hide_last_played_game", label: "Son oynadığım oyunu gizle", hint: "Son oynadığın oyun bilgisi gösterildiğinde diğer oyunculardan gizlenir.", icon: ShieldCheck },
  ] as const;

  function toggle(key: typeof rows[number]["key"], checked: boolean) {
    save.mutate({ ...settings, [key]: checked });
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 pb-10">
      <header className="space-y-1">
        <h1 className="text-3xl font-extrabold">Aktiflik Durumum</h1>
        <p className="text-sm text-muted-foreground">Aktiflik bilgilerini ve oyun görünürlüğünü kimlerin görebileceğini yönet.</p>
      </header>

      <section className="panel space-y-5 p-5 sm:p-6" aria-label="Gizlilik ayarları">
        {rows.map(({ key, label, hint, icon: Icon }) => (
          <div key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <Label htmlFor={key} className="text-sm font-semibold">{label}</Label>
                <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
              </div>
            </div>
            <Switch id={key} checked={settings[key]} disabled={save.isPending || me.is_guest} onCheckedChange={(checked) => toggle(key, checked)} />
          </div>
        ))}
      </section>

      <section className="panel space-y-3 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Users className="size-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-bold">Kimler görebilir?</h2>
        </div>
        <p className="text-sm text-muted-foreground">Aktiflik durumunu kimlerin görebileceğini seç.</p>
        <select
          aria-label="Aktiflik durumumu kimler görebilir"
          className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={settings.activity_visibility}
          disabled={save.isPending || me.is_guest}
          onChange={(event) => save.mutate({ ...settings, activity_visibility: event.target.value as ActivitySettings["activity_visibility"] })}
        >
          <option value="followers">Takipçilerim</option>
          <option value="everyone">Herkes</option>
          <option value="nobody">Kimse</option>
        </select>
        <p className="text-xs text-muted-foreground">“Profilimdeki aktifliği gizle” açıkken aktiflik durumun herkesten gizlenir.</p>
      </section>
      {me.is_guest ? <p className="text-center text-sm text-muted-foreground">Bu ayarları kullanmak için hesabına giriş yap.</p> : null}
    </div>
  );
}
