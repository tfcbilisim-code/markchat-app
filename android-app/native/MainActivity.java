package live.markchat.app;

import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import com.getcapacitor.BridgeActivity;

/** Native entry control: never grants overlay permission from website JavaScript. */
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        Button control = new Button(this);
        control.setText("Baloncuk");
        control.setTextColor(Color.WHITE);
        control.setBackgroundTintList(android.content.res.ColorStateList.valueOf(Color.rgb(255,65,29)));
        control.setContentDescription("Yüzen baloncuk kontrolleri");
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.END | Gravity.CENTER_VERTICAL);
        params.rightMargin = dp(8);
        addContentView(control, params);
        control.setOnClickListener(v -> new AlertDialog.Builder(this)
            .setTitle("Yüzen baloncuk")
            .setMessage("MarkChat sohbet panelini oyunların ve ana ekranın üzerinde aç. İzin ekranından döndükten sonra Başlat’a tekrar dokun. Baloncuğu bildirimden veya panelden kapatabilirsin.")
            .setPositiveButton("Başlat", (d,w) -> startBubble())
            .setNeutralButton("Durdur", (d,w) -> stopService(new Intent(this, FloatingBubbleService.class)))
            .setNegativeButton("Vazgeç", null).show());
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private void startBubble() {
        if (!Settings.canDrawOverlays(this)) {
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + getPackageName())));
            return;
        }
        try {
            Intent service = new Intent(this, FloatingBubbleService.class);
            if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(service);
            else startService(service);
        } catch (RuntimeException e) {
            new AlertDialog.Builder(this).setMessage("Baloncuk açılamadı. Diğer uygulamaların üzerinde göster iznini kontrol edip tekrar dene.")
                .setPositiveButton("Tamam", null).show();
        }
    }
}