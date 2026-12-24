import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { ANDROID_APP_MARK } from "@/lib/app-install";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/yuzen-baloncuk")({
  validateSearch: (search: Record<string, unknown>): { islem?: string } =>
    typeof search["islem"] === "string" ? { islem: search["islem"] } : {},
  head: () => pageHead("Yüzen Baloncuk", "Android oyun içi sohbet baloncuğunu aktifleştir, kapat ve gerekli izinleri yönet."),
  component: BubbleSettings,
});

function BubbleSettings() {
  const hydrated = useHydrated();
  const androidApp = hydrated && navigator.userAgent.includes(ANDROID_APP_MARK);
  const { islem } = Route.useSearch();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Yüzen Baloncuk</h1>
        <p className="mt-2 text-sm text-muted-foreground">Oyunların ve ana ekranın üzerinde MarkChat sohbetlerine ulaş.</p>
      </div>
      <section aria-label="Baloncuk kontrolleri" className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Aktifleştir / Kapat</h2>
        <p className="text-sm text-muted-foreground">Baloncuk yalnızca MarkChat uygulamasından çıktığında görünür. Kapat, baloncuğu ve devam eden ekran kaydını durdurur.</p>
        {androidApp ? (
          <>
            <div className="flex flex-wrap gap-3">
              <Button asChild><Link to="/yuzen-baloncuk" search={{ islem: "aktiflestir" }} reloadDocument>Aktifleştir</Link></Button>
              <Button asChild variant="outline"><Link to="/yuzen-baloncuk" search={{ islem: "kapat" }} reloadDocument>Kapat</Link></Button>
            </div>
            {islem ? <p role="status" className="text-sm text-muted-foreground">Bu kontrol için yeni APK sürümü gerekir. APK’yı güncelledikten sonra tekrar dene.</p> : null}
          </>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">Bu özellik yalnızca MarkChat Android APK uygulamasında kullanılabilir. Tarayıcıda ve iPhone’da diğer uygulamaların üzerinde baloncuk açılamaz.</p>
        )}
      </section>
      <section aria-label="Baloncuk izni" className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Diğer uygulamaların üzerinde göster</h2>
        <p className="text-sm text-muted-foreground">İlk kullanımda Android’in istediği izni ver. İzni vermeden baloncuk açılamaz.</p>
        {androidApp ? <Button asChild variant="outline"><Link to="/yuzen-baloncuk" search={{ islem: "izin" }} reloadDocument>İzin ayarlarını aç</Link></Button> : null}
      </section>
      <section aria-label="Oyun algılama izni" className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Oyun algılama izni</h2>
        <p className="text-sm text-muted-foreground">Girdiğin oyunu algılayıp üstte bildirim göstermesi ve doğru oyun sohbetini açması için Kullanım erişimi iznini ver.</p>
        {androidApp ? <Button asChild variant="outline"><Link to="/yuzen-baloncuk" search={{ islem: "kullanim-izin" }} reloadDocument>Oyun algılama iznini aç</Link></Button> : null}
      </section>
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Nasıl kullanılır?</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Baloncuğa dokunarak paneli aç; sürükleyerek yerini değiştir.</li>
          <li>Panelin dışındaki boş alana dokunarak paneli kapat.</li>
          <li>Ekran videosu kaydını paneldeki kayıt düğmesinden başlat ve durdur. Android her kayıt için ayrıca onay ister.</li>
        </ul>
      </section>
    </div>
  );
}
