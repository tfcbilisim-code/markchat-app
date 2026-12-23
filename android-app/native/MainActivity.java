 package live.markchat.app;

import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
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
        control.setTextSize(11);
        control.setAllCaps(false);
        control.setTextColor(Color.WHITE);
        control.setPadding(dp(12), dp(6), dp(12), dp(6));
        control.setMinWidth(0);
        control.setMinimumWidth(0);
        control.setMinHeight(0);
        control.setMinimumHeight(0);
        control.setAlpha(0.82f);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.rgb(255, 65, 29));
        bg.setCornerRadius(dp(99));
        control.setBackground(bg);
        control.setContentDescription("Yüzen baloncuk kontrolleri");
        FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.END | Gravity.CENTER_VERTICAL);
        params.rightMargin = dp(8);
        addContentView(control, params);
        control.setOnClickListener(v -> new AlertDialog.Builder(this)
            .setTitle("Yüzen baloncuk")
            .setMessage("MarkChat sohbet panelini oyunların ve ana ekranın üzerinde aç. Baloncuk sadece uygulamadan çıktığında görünür. İzin ekranından döndükten sonra Başlat'a tekrar dokun.")
            .setPositiveButton("Başlat", (d, w) -> startBubble())
            .setNeutralButton("Durdur", (d, w) -> stopService(new Intent(this, FloatingBubbleService.class)))
            .setNegativeButton("Vazgeç", null).show());
    }

    @Override public void onResume() {
        super.onResume();
        FloatingBubbleService.setAppVisible(true);
    }

    @Override public void onPause() {
        FloatingBubbleService.setAppVisible(false);
        super.onPause();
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
