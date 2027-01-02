import { createFileRoute, Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";

import { AccountSettings } from "@/components/mc/account-settings";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/ayarlar")({
  head: () => pageHead("Ayarlar", "Bildirimlerini, şifreni ve e-postanı yönet; destek hattına ulaş; kullanıcı sözleşmesini oku."),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Ayarlar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Bildirimler, hesap, destek hattı ve kullanıcı sözleşmesi.</p>
      </div>
      <AccountSettings />
      <p className="text-sm text-muted-foreground">
        Profil resmi, arka plan ve ad için{" "}
        <Button asChild variant="link" className="h-auto p-0"><Link to="/profil-duzenle"><Pencil />Profili düzenle</Link></Button>
      </p>
    </div>
  );
}
