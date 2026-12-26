package live.markchat.app;

import android.app.AlertDialog;
import android.Manifest;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

/** Only settings-page taps open native controls; no JavaScript privilege bridge. */
public class MainActivity extends BridgeActivity {
    private boolean pendingEnable;
    private static final String OFFLINE_PAGE = "file:///android_asset/public/offline.html";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String action = BubbleCommand.action(BuildConfig.MARKCHAT_SITE_URL,
                    view.getUrl(), request.getUrl().toString(), request.isForMainFrame(),
                    request.hasGesture(), request.isRedirect());
                if (action != null) {
                    confirmAction(action);
                    return true;
                }
                return super.shouldOverrideUrlLoading(view, request);
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    String failing = request.getUrl() != null ? request.getUrl().toString() : "";
                    if (!failing.startsWith("file:///android_asset/")) {
                        view.stopLoading();
                        view.loadUrl(OFFLINE_PAGE);
                        return;
                    }
                }
                super.onReceivedError(view, request, error);
            }
        });
    }

    @Override public void onResume() {
        super.onResume();
        FloatingBubbleService.setAppVisible(true);
        if (pendingEnable) {
            pendingEnable = false;
            if (Settings.canDrawOverlays(this)) startBubble();
            else showMessage("İzin verilmedi. Baloncuğu açmak için diğer uygulamaların üzerinde göster iznini ver.");
        }
    }

        @Override public void onPause() {
        FloatingBubbleService.setAppVisible(false);
        syncCallBubbleFromWeb();
        super.onPause();
    }

    private void syncCallBubbleFromWeb() {
        if (bridge == null || bridge.getWebView() == null) return;
        bridge.getWebView().evaluateJavascript(
            "(function(){try{return JSON.stringify(window.__mcCallState||{active:false,path:'/mesajlar'});}catch(e){return '{\"active\":false,\"path\":\"/mesajlar\"}';}})()",
            raw -> {
                boolean active = false;
                String path = "/mesajlar";
                try {
                    if (raw != null && !"null".equals(raw)) {
                        String json = raw.startsWith("\"") ? new org.json.JSONTokener(raw).nextValue().toString() : raw;
                        org.json.JSONObject obj = new org.json.JSONObject(json);
                        active = obj.optBoolean("active", false);
                        String p = obj.optString("path", "/mesajlar");
                        if (p.startsWith("/")) path = p;
                    }
                } catch (Exception ignored) {}
                FloatingBubbleService.setCallState(active, path);
                if (active && Settings.canDrawOverlays(this)) {
                    try {
                        Intent service = new Intent(this, FloatingBubbleService.class);
                        service.setAction("call_state");
                        service.putExtra("callActive", true);
                        service.putExtra("callPath", path);
                        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(service);
                        else startService(service);
                    } catch (RuntimeException ignored) {}
                }
            }
        );
    }

       private void confirmAction(String action) {
        if ("izin".equals(action)) {
            new AlertDialog.Builder(this).setTitle("Baloncuk izni")
                .setMessage("MarkChat için diğer uygulamaların üzerinde göster iznini yönet.")
                .setPositiveButton("İzin ayarlarını aç", (d, w) -> openPermission(false))
                .setNegativeButton("Vazgeç", null).show();
        } else if ("kullanim-izin".equals(action)) {
            new AlertDialog.Builder(this).setTitle("Oyun algılama izni")
                .setMessage("Baloncuğun girdiğin oyunu tanıyıp doğrudan o oyunun sohbetini açabilmesi için Kullanım erişimi iznini ver.")
                .setPositiveButton("İzin ayarlarını aç", (d, w) -> {
                    try {
                        startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
                    } catch (RuntimeException e) {
                        showMessage("Ayarlar açılamadı. Telefon ayarlarından Kullanım erişimi bölümünden MarkChat'e izin ver.");
                    }
                })
                .setNegativeButton("Vazgeç", null).show();
        } else if ("kapat".equals(action)) {

            new AlertDialog.Builder(this).setTitle("Yüzen Baloncuk")
                .setMessage("Baloncuk kapatılacak. Devam eden ekran kaydı varsa durdurulup kaydedilecek.")
                .setPositiveButton("Kapat", (d, w) -> {
                    pendingEnable = false;
                    stopService(new Intent(this, FloatingBubbleService.class));
                    showMessage("Baloncuk kapatıldı.");
                }).setNegativeButton("Vazgeç", null).show();
        } else {
            new AlertDialog.Builder(this).setTitle("Yüzen Baloncuk")
                .setMessage("Baloncuk yalnızca MarkChat’ten çıktığında, oyunun veya ana ekranın üzerinde görünecek.")
                .setPositiveButton("Aktifleştir", (d, w) -> startBubble())
                .setNegativeButton("Vazgeç", null).show();
        }
    }

    private void openPermission(boolean enableAfter) {
        pendingEnable = enableAfter;
        try {
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + getPackageName())));
        } catch (RuntimeException e) {
            pendingEnable = false;
            showMessage("İzin ayarları açılamadı. Telefon ayarlarından MarkChat için diğer uygulamaların üzerinde göster iznini kontrol et.");
        }
    }

    private void showMessage(String message) {
        new AlertDialog.Builder(this).setMessage(message).setPositiveButton("Tamam", null).show();
    }

         private void startBubble() {
        if (!Settings.canDrawOverlays(this)) {
            openPermission(true);
            return;
        }
        if (android.os.Build.VERSION.SDK_INT >= 23
                && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1001);
        }

        try {
            Intent service = new Intent(this, FloatingBubbleService.class);
            if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(service);
            else startService(service);
            new AlertDialog.Builder(this)
                .setMessage("Baloncuk hazır. Uygulamadan çıktığında (ana ekranda veya oyunda) kenarda görünecek.")
                .setPositiveButton("Tamam", null).show();
        } catch (RuntimeException e) {
            new AlertDialog.Builder(this)
                .setMessage("Baloncuk açılamadı. Diğer uygulamaların üzerinde göster iznini kontrol edip tekrar dene.")
                .setPositiveButton("Tamam", null).show();
        }
    }
}
