package live.markchat.app;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

/** User-started overlay; private to this APK, no token/JavaScript bridge. */
public class FloatingBubbleService extends Service {
    private static final String CHANNEL = "markchat_bubble";
    private static final int NOTICE = 71;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static WeakReference<FloatingBubbleService> active = new WeakReference<>(null);
    private static volatile boolean appVisible = false;

    public static void setAppVisible(boolean visible) {
        appVisible = visible;
        MAIN.post(() -> {
            FloatingBubbleService svc = active.get();
            if (svc != null) svc.syncVisibility();
        });
    }

    private WindowManager windows;
    private ImageView bubble;
    private LinearLayout panel;
    private WebView web;
    private WindowManager.LayoutParams bubbleParams;
    private WindowManager.LayoutParams panelParams;
    private final int base = Color.rgb(35, 37, 50);
    private final int orange = Color.rgb(255, 65, 29);
    private String currentPath = "/oyun-odalari";
    private final List<TabItem> tabItems = new ArrayList<>();

    private static class TabItem {
        final String path;
        final TextView label;
        final View underline;
        TabItem(String path, TextView label, View underline) {
            this.path = path; this.label = label; this.underline = underline;
        }
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
        if (!Settings.canDrawOverlays(this)) { stopSelf(); return START_NOT_STICKY; }
        active = new WeakReference<>(this);
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (android.os.Build.VERSION.SDK_INT >= 26)
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Yüzen baloncuk", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, FloatingBubbleService.class).setAction("stop"),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder builder = android.os.Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        Notification notification = builder
                .setSmallIcon(R.drawable.bubble_notification)
                .setContentTitle("MarkChat baloncuk açık")
                .setContentText("Uygulamadan çıkınca logoya dokunarak sohbeti aç.")
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(null, "Kapat", stop).build())
                .build();
        try {
            if (android.os.Build.VERSION.SDK_INT >= 34)
                startForeground(NOTICE, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            else startForeground(NOTICE, notification);
            if (bubble == null) createBubble();
            syncVisibility();
        } catch (RuntimeException e) { stopSelf(); }
        return START_NOT_STICKY;
    }

    private void syncVisibility() {
        if (appVisible) {
            closePanel();
            if (bubble != null) bubble.setVisibility(View.GONE);
        } else if (bubble != null && panel == null) {
            bubble.setVisibility(View.VISIBLE);
        }
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private int width() {
        return android.os.Build.VERSION.SDK_INT >= 30
                ? windows.getCurrentWindowMetrics().getBounds().width()
                : getResources().getDisplayMetrics().widthPixels;
    }

    private int height() {
        return android.os.Build.VERSION.SDK_INT >= 30
                ? windows.getCurrentWindowMetrics().getBounds().height()
                : getResources().getDisplayMetrics().heightPixels;
    }

    private GradientDrawable surface(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(radius));
        return d;
    }

    private WindowManager.LayoutParams layout(int w, int h, int flags) {
        int type = android.os.Build.VERSION.SDK_INT >= 26
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, h, type, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        return p;
    }

    private void createBubble() {
        windows = getSystemService(WindowManager.class);
        bubble = new ImageView(this);
        bubble.setImageResource(R.mipmap.ic_launcher);
        bubble.setScaleType(ImageView.ScaleType.CENTER_CROP);
        bubble.setContentDescription("MarkChat sohbet panelini aç");
        bubble.setBackground(surface(orange, 100));
        bubble.setClipToOutline(true);
        bubble.setAlpha(0.75f);
        if (appVisible) bubble.setVisibility(View.GONE);
        int size = dp(56);
        bubbleParams = layout(size, size, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        bubbleParams.x = OverlayPosition.edge(width(), width(), size);
        bubbleParams.y = OverlayPosition.clamp(dp(160), height(), size);
        bubble.setOnClickListener(v -> openPanel());
        bubble.setOnTouchListener(new View.OnTouchListener() {
            float sx, sy; int x, y; boolean dragged;
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        sx = event.getRawX(); sy = event.getRawY();
                        x = bubbleParams.x; y = bubbleParams.y; dragged = false; return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = event.getRawX() - sx, dy = event.getRawY() - sy;
                        if (Math.hypot(dx, dy) > ViewConfiguration.get(FloatingBubbleService.this).getScaledTouchSlop())
                            dragged = true;
                        if (dragged) {
                            bubbleParams.x = OverlayPosition.clamp(x + (int) dx, width(), size);
                            bubbleParams.y = OverlayPosition.clamp(y + (int) dy, height(), size);
                            update(bubble, bubbleParams);
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!dragged) v.performClick();
                        else {
                            bubbleParams.x = OverlayPosition.edge(bubbleParams.x, width(), size);
                            update(bubble, bubbleParams);
                        }
                        return true;
                    case MotionEvent.ACTION_CANCEL: return true;
                    default: return false;
                }
            }
        });
        windows.addView(bubble, bubbleParams);
    }

    private View makeTopTab(String title, String path) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(dp(10), dp(4), dp(10), dp(2));

        TextView tv = new TextView(this);
        tv.setText(title);
        tv.setTextSize(13);
        tv.setTypeface(null, Typeface.BOLD);
        tv.setSingleLine(true);
        tv.setTextColor(Color.argb(200, 255, 255, 255));
        box.addView(tv);

        View line = new View(this);
        line.setBackground(surface(orange, 2));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(3));
        lp.topMargin = dp(4);
        box.addView(line, lp);

        tabItems.add(new TabItem(path, tv, line));
        box.setOnClickListener(v -> load(path));
        return box;
    }

    private void updateActiveTab() {
        for (TabItem t : tabItems) {
            boolean activeTab = t.path.equals(currentPath);
            t.label.setTextColor(activeTab ? Color.WHITE : Color.argb(175, 255, 255, 255));
            t.underline.setVisibility(activeTab ? View.VISIBLE : View.INVISIBLE);
        }
    }

    private View makeActionIcon(String label, Drawable icon, Runnable action) {
        LinearLayout item = new LinearLayout(this);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setGravity(Gravity.CENTER_HORIZONTAL);
        item.setPadding(dp(4), dp(8), dp(4), dp(8));

        ImageView iv = new ImageView(this);
        iv.setImageDrawable(icon);
        LinearLayout.LayoutParams ip = new LinearLayout.LayoutParams(dp(42), dp(42));
        item.addView(iv, ip);

        TextView tv = new TextView(this);
        tv.setText(label);
        tv.setTextSize(10);
        tv.setTextColor(Color.WHITE);
        tv.setSingleLine(true);
        tv.setEllipsize(TextUtils.TruncateAt.END);
        tv.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams tp = new LinearLayout.LayoutParams(-1, -2);
        tp.topMargin = dp(3);
        item.addView(tv, tp);

        item.setOnClickListener(v -> action.run());
        return item;
    }

    private View makeRightLogoItem(String label, Runnable action) {
        LinearLayout item = new LinearLayout(this);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setGravity(Gravity.CENTER_HORIZONTAL);
        item.setPadding(dp(4), dp(6), dp(4), dp(6));

        ImageView iv = new ImageView(this);
        iv.setImageResource(R.mipmap.ic_launcher);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        iv.setBackground(surface(orange, 100));
        iv.setClipToOutline(true);
        LinearLayout.LayoutParams ip = new LinearLayout.LayoutParams(dp(42), dp(42));
        item.addView(iv, ip);

        TextView tv = new TextView(this);
        tv.setText(label);
        tv.setTextSize(10);
        tv.setTextColor(Color.WHITE);
        tv.setSingleLine(true);
        tv.setEllipsize(TextUtils.TruncateAt.END);
        tv.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams tp = new LinearLayout.LayoutParams(-1, -2);
        tp.topMargin = dp(3);
        item.addView(tv, tp);

        item.setOnClickListener(v -> action.run());
        return item;
    }

    private TextView makeSmallControl(String symbol, String desc, Runnable action) {
        TextView tv = new TextView(this);
        tv.setText(symbol);
        tv.setTextSize(18);
        tv.setTypeface(null, Typeface.BOLD);
        tv.setTextColor(Color.WHITE);
        tv.setGravity(Gravity.CENTER);
        tv.setContentDescription(desc);
        tv.setPadding(dp(10), 0, dp(10), 0);
        tv.setOnClickListener(v -> action.run());
        return tv;
    }

    private Drawable roomIcon() {
        return new Drawable() {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override public void draw(Canvas c) {
                Rect b = getBounds();
                float w = b.width(), h = b.height();
                p.setStyle(Paint.Style.FILL);
                p.setColor(Color.rgb(92, 42, 168));
                c.drawRoundRect(new RectF(w * 0.08f, h * 0.14f, w * 0.92f, h * 0.86f), w * 0.24f, h * 0.24f, p);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(w * 0.06f);
                p.setColor(Color.rgb(255, 86, 56));
                c.drawArc(new RectF(w * 0.14f, h * 0.08f, w * 0.86f, h * 0.84f), 180, 180, false, p);
                p.setStyle(Paint.Style.FILL);
                p.setColor(Color.WHITE);
                c.drawRoundRect(new RectF(w * 0.26f, h * 0.42f, w * 0.74f, h * 0.70f), w * 0.12f, h * 0.12f, p);
                p.setColor(Color.rgb(92, 42, 168));
                c.drawCircle(w * 0.41f, h * 0.56f, w * 0.06f, p);
                c.drawCircle(w * 0.59f, h * 0.56f, w * 0.06f, p);
            }
            @Override public void setAlpha(int a) {}
            @Override public void setColorFilter(ColorFilter cf) {}
            @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
        };
    }

    private Drawable recordIcon() {
        return new Drawable() {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override public void draw(Canvas c) {
                Rect b = getBounds();
                float w = b.width(), h = b.height();
                p.setStyle(Paint.Style.FILL);
                p.setColor(Color.rgb(218, 36, 36));
                c.drawRoundRect(new RectF(w * 0.10f, h * 0.20f, w * 0.70f, h * 0.80f), w * 0.16f, h * 0.16f, p);
                Path tri = new Path();
                tri.moveTo(w * 0.68f, h * 0.40f);
                tri.lineTo(w * 0.92f, h * 0.26f);
                tri.lineTo(w * 0.92f, h * 0.74f);
                tri.lineTo(w * 0.68f, h * 0.60f);
                tri.close();
                c.drawPath(tri, p);
                p.setColor(Color.WHITE);
                c.drawCircle(w * 0.40f, h * 0.50f, w * 0.12f, p);
            }
            @Override public void setAlpha(int a) {}
            @Override public void setColorFilter(ColorFilter cf) {}
            @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
        };
    }

    private Drawable screenshotIcon() {
        return new Drawable() {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override public void draw(Canvas c) {
                Rect b = getBounds();
                float w = b.width(), h = b.height();
                p.setStyle(Paint.Style.FILL);
                p.setColor(Color.rgb(235, 238, 244));
                c.drawRoundRect(new RectF(w * 0.08f, h * 0.16f, w * 0.92f, h * 0.82f), w * 0.14f, h * 0.14f, p);
                p.setColor(Color.rgb(92, 98, 114));
                c.drawRoundRect(new RectF(w * 0.16f, h * 0.26f, w * 0.84f, h * 0.72f), w * 0.08f, h * 0.08f, p);
                p.setColor(Color.rgb(225, 48, 48));
                c.drawCircle(w * 0.72f, h * 0.72f, w * 0.16f, p);
                p.setColor(Color.WHITE);
                c.drawCircle(w * 0.72f, h * 0.72f, w * 0.06f, p);
            }
            @Override public void setAlpha(int a) {}
            @Override public void setColorFilter(ColorFilter cf) {}
            @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
        };
    }

    private void injectOverlayCss(WebView view) {
        String js = "(function(){var id='mc-overlay-css';if(!document.getElementById(id)){"
                + "var s=document.createElement('style');s.id=id;"
                + "s.textContent='header,nav[aria-label=\"Alt menü\"],nav[aria-label=\"Üst menü\"]{display:none!important;}"
                + "html,body{background:transparent!important;padding-top:0!important;padding-bottom:8px!important;}"
                + "main{padding-top:4px!important;padding-bottom:12px!important;}';"
                + "document.head.appendChild(s);}})();";
        view.evaluateJavascript(js, null);
    }

    private void openPanel() {
        if (panel != null || appVisible) return;
        bubble.setVisibility(View.GONE);
        tabItems.clear();

        panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(6), dp(6), dp(6), dp(6));
        panel.setBackground(surface(0xc91e2130, 18));

        // Top bar with underlined tabs
        LinearLayout topRow = new LinearLayout(this);
        topRow.setOrientation(LinearLayout.HORIZONTAL);
        topRow.setGravity(Gravity.CENTER_VERTICAL);

        HorizontalScrollView scroll = new HorizontalScrollView(this);
        scroll.setHorizontalScrollBarEnabled(false);
        LinearLayout tabs = new LinearLayout(this);
        tabs.setOrientation(LinearLayout.HORIZONTAL);
        tabs.addView(makeTopTab("Canlı Oyun Odaları", "/oyun-odalari"));
        tabs.addView(makeTopTab("Oyun Sohbeti", "/oyunlar?sekme=sohbet"));
        tabs.addView(makeTopTab("Sohbet", "/mesajlar?tur=arkadaslar"));
        tabs.addView(makeTopTab("Bildirimler", "/bildirimler"));
        tabs.addView(makeTopTab("Minecraft", "/oyunlar?oyun=minecraft&sekme=sohbet"));
        scroll.addView(tabs);
        topRow.addView(scroll, new LinearLayout.LayoutParams(0, -2, 1));
        topRow.addView(makeSmallControl("–", "Küçült", this::closePanel));
        topRow.addView(makeSmallControl("×", "Kapat", this::stopSelf));
        panel.addView(topRow, new LinearLayout.LayoutParams(-1, dp(42)));

        // Main body: left icons | center clean content | right MarkChat logos
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.HORIZONTAL);

        ScrollView leftScroll = new ScrollView(this);
        leftScroll.setVerticalScrollBarEnabled(false);
        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        left.setGravity(Gravity.CENTER_HORIZONTAL);
        left.addView(makeActionIcon("Canlı O..", roomIcon(), () -> load("/oyun-odalari")));
        left.addView(makeActionIcon("Ekran K..", recordIcon(), () ->
                Toast.makeText(this, "Ekran kaydı sonraki adımda eklenecek.", Toast.LENGTH_SHORT).show()));
        left.addView(makeActionIcon("Ekran F..", screenshotIcon(), () ->
                Toast.makeText(this, "Ekran fotoğrafı sonraki adımda eklenecek.", Toast.LENGTH_SHORT).show()));
        leftScroll.addView(left);
        body.addView(leftScroll, new LinearLayout.LayoutParams(dp(64), -1));

        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString() + " MarkChatApp");
        CookieManager.getInstance().setAcceptCookie(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                android.net.Uri uri = request.getUrl();
                android.net.Uri site = android.net.Uri.parse(BuildConfig.MARKCHAT_SITE_URL);
                return !"https".equals(uri.getScheme()) || !site.getHost().equals(uri.getHost()) || site.getPort() != uri.getPort();
            }
            @Override public void onPageFinished(WebView view, String url) {
                injectOverlayCss(view);
                MAIN.postDelayed(() -> {
                    if (web != null) injectOverlayCss(web);
                }, 400);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame())
                    Toast.makeText(FloatingBubbleService.this, "Panel yüklenemedi. İnternet bağlantını kontrol et.", Toast.LENGTH_LONG).show();
            }
        });
        body.addView(web, new LinearLayout.LayoutParams(0, -1, 1));

        ScrollView rightScroll = new ScrollView(this);
        rightScroll.setVerticalScrollBarEnabled(false);
        LinearLayout right = new LinearLayout(this);
        right.setOrientation(LinearLayout.VERTICAL);
        right.setGravity(Gravity.CENTER_HORIZONTAL);
        right.addView(makeRightLogoItem("Kişisel", () -> load("/mesajlar?tur=arkadaslar")));
        right.addView(makeRightLogoItem("Topluluk", () -> load("/mesajlar?tur=topluluklar")));
        right.addView(makeRightLogoItem("Gruplar", () -> load("/mesajlar?tur=gruplar")));
        right.addView(makeRightLogoItem("MarkChat", this::openApp));
        rightScroll.addView(right);
        body.addView(rightScroll, new LinearLayout.LayoutParams(dp(64), -1));

        panel.addView(body, new LinearLayout.LayoutParams(-1, 0, 1));

        int pw = Math.max(dp(280), width() - dp(20));
        int ph = Math.max(dp(240), (int) (height() * 0.78));
        panelParams = layout(Math.min(pw, width()), Math.min(ph, height()), 0);
        panelParams.x = (width() - panelParams.width) / 2;
        panelParams.y = (height() - panelParams.height) / 2;
        panelParams.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        windows.addView(panel, panelParams);

        load(currentPath);
        panel.setFocusableInTouchMode(true);
        panel.setOnKeyListener((v, keyCode, event) -> {
            if (keyCode != KeyEvent.KEYCODE_BACK) return false;
            if (event.getAction() == KeyEvent.ACTION_UP) closePanel();
            return true;
        });
        panel.requestFocus();
    }

    private void load(String path) {
        currentPath = path;
        updateActiveTab();
        if (web != null) web.loadUrl(BuildConfig.MARKCHAT_SITE_URL + path);
    }

    private void openApp() {
        startActivity(new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT));
        closePanel();
    }

    private void update(View view, WindowManager.LayoutParams p) {
        try { windows.updateViewLayout(view, p); } catch (RuntimeException e) { stopSelf(); }
    }

    private void closePanel() {
        if (panel == null) return;
        if (web != null) {
            web.stopLoading();
            if (web.getParent() instanceof ViewGroup) ((ViewGroup) web.getParent()).removeView(web);
            web.removeAllViews();
            web.destroy();
            web = null;
        }
        remove(panel);
        panel = null;
        if (bubble != null && !appVisible) bubble.setVisibility(View.VISIBLE);
    }

    private void remove(View view) {
        if (view != null && windows != null)
            try { windows.removeView(view); } catch (IllegalArgumentException ignored) {}
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        boolean reopen = panel != null;
        closePanel();
        if (bubble != null) {
            int size = dp(56);
            bubbleParams.x = OverlayPosition.edge(bubbleParams.x, width(), size);
            bubbleParams.y = OverlayPosition.clamp(bubbleParams.y, height(), size);
            update(bubble, bubbleParams);
        }
        if (reopen && !appVisible) openPanel();
    }

    @Override public void onDestroy() {
        if (active.get() == this) active = new WeakReference<>(null);
        closePanel();
        remove(bubble);
        bubble = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
