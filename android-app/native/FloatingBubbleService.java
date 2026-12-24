package live.markchat.app;

import android.app.*;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.MediaRecorder;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.File;
import java.io.FileInputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.text.SimpleDateFormat;
import java.util.*;

/** User-started overlay with floating circular icon tabs, foreground game detection, translucent card and screen video recording. */
public class FloatingBubbleService extends Service {
    private static final String CHANNEL = "markchat_bubble";
    private static final int NOTICE = 71;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static WeakReference<FloatingBubbleService> active = new WeakReference<>(null);
    private static volatile boolean appVisible = false;

    private static final Map<String, String> PACKAGE_GAMES = new HashMap<>();
    static {
        PACKAGE_GAMES.put("com.mojang.minecraftpe", "minecraft");
        PACKAGE_GAMES.put("com.mojang.minecrafttrialpe", "minecraft");
        PACKAGE_GAMES.put("com.supercell.brawlstars", "brawl_stars");
        PACKAGE_GAMES.put("com.roblox.client", "roblox");
        PACKAGE_GAMES.put("com.innersloth.spacemafia", "among_us");
        PACKAGE_GAMES.put("com.tencent.ig", "pubg_mobile");
        PACKAGE_GAMES.put("com.pubg.imobile", "pubg_mobile");
        PACKAGE_GAMES.put("com.pubg.krmobile", "pubg_mobile");
        PACKAGE_GAMES.put("com.rekoo.pubgm", "pubg_mobile");
        PACKAGE_GAMES.put("com.vng.pubgmobile", "pubg_mobile");
        PACKAGE_GAMES.put("com.mobile.legends", "mobile_legends");
        PACKAGE_GAMES.put("com.supercell.clashroyale", "clash_royale");
        PACKAGE_GAMES.put("com.supercell.clashofclans", "clash_of_clans");
        PACKAGE_GAMES.put("air.com.lunime.gachalife", "gacha_life");
        PACKAGE_GAMES.put("air.com.lunime.gachalife2", "gacha_life");
    }

    public static void setAppVisible(boolean visible) {
        appVisible = visible;
        MAIN.post(() -> {
            FloatingBubbleService svc = active.get();
            if (svc != null) svc.syncVisibility();
        });
    }

    private WindowManager windows;
    private ImageView bubble;
    private FrameLayout panelRoot;
    private WebView web;
    private WindowManager.LayoutParams bubbleParams;
    private WindowManager.LayoutParams panelParams;
    private final int orange = Color.rgb(255, 65, 29);
    private final int circleDark = 0xcc1e2230;
    private final int recRed = Color.rgb(220, 38, 38);
    private String currentPath = "/mesajlar";
    private final List<CircleTab> circleTabs = new ArrayList<>();

    private MediaProjection projection;
    private VirtualDisplay virtualDisplay;
    private MediaRecorder recorder;
    private File pendingVideoFile;
    private boolean recording = false;
    private ImageView recordButton;

    private static class CircleTab {
        final String key;
        final String path;
        final ImageView button;
        CircleTab(String key, String path, ImageView button) {
            this.key = key;
            this.path = path;
            this.button = button;
        }
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) {
            stopRecording();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!Settings.canDrawOverlays(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        active = new WeakReference<>(this);

        boolean captureGranted = intent != null && "capture_granted".equals(intent.getAction());
        ensureForeground(captureGranted);

        if (bubble == null) createBubble();
        syncVisibility();

        if (captureGranted) {
            String mode = intent.getStringExtra("mode");
            int code = intent.getIntExtra("resultCode", Activity.RESULT_CANCELED);
            Intent data = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra("data", Intent.class)
                    : intent.getParcelableExtra("data");
            if (data != null && "record".equals(mode)) {
                startCapture(code, data);
            }
        }
        return START_NOT_STICKY;
    }

    private void ensureForeground(boolean withProjection) {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Yüzen baloncuk", NotificationManager.IMPORTANCE_LOW));
        }
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, FloatingBubbleService.class).setAction("stop"),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        Notification notification = builder
                .setSmallIcon(R.drawable.bubble_notification)
                .setContentTitle(recording ? "Ekran videosu kaydediliyor..." : "MarkChat baloncuk açık")
                .setContentText(recording ? "Durdurup galeriye kaydetmek için Kapat'a veya kayıt tuşuna bas." : "Uygulamadan çıkınca logoya dokunarak aç.")
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(null, "Kapat", stop).build())
                .build();
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                int type = ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                        | (withProjection ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION : 0);
                startForeground(NOTICE, notification, type);
            } else if (Build.VERSION.SDK_INT >= 29 && withProjection) {
                startForeground(NOTICE, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            } else {
                startForeground(NOTICE, notification);
            }
        } catch (RuntimeException e) {
            Toast.makeText(this, "Ön plan izni hatası: " + e.getMessage(), Toast.LENGTH_LONG).show();
            stopSelf();
        }
    }

    private void syncVisibility() {
        if (appVisible) {
            closePanel();
            if (bubble != null) bubble.setVisibility(View.GONE);
        } else if (bubble != null && panelRoot == null) {
            bubble.setVisibility(View.VISIBLE);
        }
    }

    private boolean hasUsageAccess() {
        AppOpsManager appOps = (AppOpsManager) getSystemService(APP_OPS_SERVICE);
        if (appOps == null) return false;
        int mode = Build.VERSION.SDK_INT >= 29
                            ? appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), getPackageName())
                : appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, android.os.Process.myUid(), getPackageName());
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    private String detectForegroundGame() {
        if (!hasUsageAccess()) return "tumu";
        UsageStatsManager usm = (UsageStatsManager) getSystemService(USAGE_STATS_SERVICE);
        if (usm == null) return "tumu";
        long now = System.currentTimeMillis();
        String lastPackage = null;
        long lastTime = 0L;
        String myPkg = getPackageName();
        try {
            UsageEvents events = usm.queryEvents(now - 60L * 60L * 1000L, now);
            UsageEvents.Event event = new UsageEvents.Event();
            while (events != null && events.hasNextEvent()) {
                events.getNextEvent(event);
                if (event.getEventType() == UsageEvents.Event.MOVE_TO_FOREGROUND) {
                    String pkg = event.getPackageName();
                    if (pkg != null && !pkg.equals(myPkg) && event.getTimeStamp() >= lastTime) {
                        lastTime = event.getTimeStamp();
                        lastPackage = pkg;
                    }
                }
            }
            if (lastPackage == null) {
                List<UsageStats> stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, now - 24L * 60L * 60L * 1000L, now);
                if (stats != null) {
                    for (UsageStats s : stats) {
                        String pkg = s.getPackageName();
                        if (pkg != null && !pkg.equals(myPkg) && s.getLastTimeUsed() >= lastTime) {
                            lastTime = s.getLastTimeUsed();
                            lastPackage = pkg;
                        }
                    }
                }
            }
        } catch (RuntimeException ignored) {
            return "tumu";
        }
        String game = lastPackage != null ? PACKAGE_GAMES.get(lastPackage) : null;
        return game != null ? game : "tumu";
    }

    private String gameChatPath() {
        return "/oyunlar?oyun=" + detectForegroundGame() + "&sekme=sohbet";
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private int width() {
        return Build.VERSION.SDK_INT >= 30
                ? windows.getCurrentWindowMetrics().getBounds().width()
                : getResources().getDisplayMetrics().widthPixels;
    }

    private int height() {
        return Build.VERSION.SDK_INT >= 30
                ? windows.getCurrentWindowMetrics().getBounds().height()
                : getResources().getDisplayMetrics().heightPixels;
    }

    private GradientDrawable surface(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(radius));
        return d;
    }

    private GradientDrawable cardSurface(int color, int radius, int strokeColor) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(radius));
        d.setStroke(dp(1), strokeColor);
        return d;
    }

    private WindowManager.LayoutParams layout(int w, int h, int flags) {
        int type = Build.VERSION.SDK_INT >= 26
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, h, type, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        return p;
    }

    private boolean isAllowedInBubble(Uri uri) {
        if (uri == null) return false;
        Uri site = Uri.parse(BuildConfig.MARKCHAT_SITE_URL);
        if (!"https".equals(uri.getScheme()) || !site.getHost().equals(uri.getHost()) || site.getPort() != uri.getPort()) {
            return false;
        }
        String p = uri.getPath();
        if (p == null) return false;
        if (p.equals("/mesajlar") || p.startsWith("/mesajlar/")) return true;
        if (p.equals("/oyun-odalari") || p.startsWith("/oda/")) return true;
        if (p.equals("/oyunlar") || p.equals("/bildirimler")) return true;
        if (p.equals("/topluluk") || p.startsWith("/topluluk/") || p.equals("/topluluklar")) return true;
        return false;
    }

    private void createBubble() {
        windows = getSystemService(WindowManager.class);
        bubble = new ImageView(this);
        bubble.setImageResource(R.mipmap.ic_launcher);
        bubble.setScaleType(ImageView.ScaleType.CENTER_CROP);
        bubble.setContentDescription("MarkChat panelini aç");
        bubble.setBackground(surface(orange, 100));
        bubble.setClipToOutline(true);
        bubble.setAlpha(0.82f);
        if (appVisible) bubble.setVisibility(View.GONE);
        int size = dp(50);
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

    private ImageView makeCircleButton(String description, String iconKind, Runnable onClick) {
        ImageView iv = new ImageView(this);
        iv.setContentDescription(description);
        iv.setBackground(surface(circleDark, 100));
        iv.setImageDrawable(new VectorIcon(iconKind));
        int pad = dp(10);
        iv.setPadding(pad, pad, pad, pad);
        iv.setScaleType(ImageView.ScaleType.FIT_CENTER);
        iv.setOnClickListener(v -> onClick.run());
        return iv;
    }

    private void addCircleTab(LinearLayout row, String key, String description, String iconKind, String path) {
        ImageView btn = makeCircleButton(description, iconKind, () -> {
            if ("gamechat".equals(key)) load(gameChatPath());
            else load(path);
        });
        circleTabs.add(new CircleTab(key, path, btn));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(42), dp(42));
        lp.leftMargin = dp(4);
        lp.rightMargin = dp(4);
        row.addView(btn, lp);
    }

    private void updateActiveTab() {
        for (CircleTab t : circleTabs) {
            boolean activeTab = "gamechat".equals(t.key)
                    ? currentPath.startsWith("/oyunlar")
                    : t.path.equals(currentPath);
            t.button.setBackground(activeTab ? cardSurface(orange, 100, 0x88ffffff) : surface(circleDark, 100));
        }
    }

    private void updateRecordButton() {
        if (recordButton != null) {
            recordButton.setBackground(surface(recording ? recRed : circleDark, 100));
        }
    }

    private class VectorIcon extends Drawable {
        final String kind;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        VectorIcon(String kind) { this.kind = kind; }

        @Override public void draw(Canvas c) {
            Rect b = getBounds();
            float w = b.width(), h = b.height();
            float sw = Math.max(2f, w * 0.09f);
            p.setColor(Color.argb(238, 255, 255, 255));
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);

            switch (kind) {
                case "record": {
                    p.setStyle(Paint.Style.FILL);
                    c.drawRoundRect(new RectF(w * 0.10f, h * 0.26f, w * 0.66f, h * 0.74f), w * 0.12f, h * 0.12f, p);
                    Path tri = new Path();
                    tri.moveTo(w * 0.68f, h * 0.42f);
                    tri.lineTo(w * 0.90f, h * 0.28f);
                    tri.lineTo(w * 0.90f, h * 0.72f);
                    tri.lineTo(w * 0.68f, h * 0.58f);
                    tri.close();
                    c.drawPath(tri, p);
                    break;
                }
                case "rooms": {
                    p.setStyle(Paint.Style.STROKE);
                    p.setStrokeWidth(sw);
                    c.drawRoundRect(new RectF(w * 0.12f, h * 0.28f, w * 0.88f, h * 0.74f), w * 0.22f, h * 0.22f, p);
                    c.drawLine(w * 0.28f, h * 0.51f, w * 0.44f, h * 0.51f, p);
                    c.drawLine(w * 0.36f, h * 0.43f, w * 0.36f, h * 0.59f, p);
                    p.setStyle(Paint.Style.FILL);
                    c.drawCircle(w * 0.64f, h * 0.47f, w * 0.05f, p);
                    c.drawCircle(w * 0.72f, h * 0.55f, w * 0.05f, p);
                    break;
                }
                case "gamechat": {
                    p.setStyle(Paint.Style.STROKE);
                    p.setStrokeWidth(sw);
                    c.drawRoundRect(new RectF(w * 0.10f, h * 0.18f, w * 0.70f, h * 0.60f), w * 0.12f, h * 0.12f, p);
                    c.drawRoundRect(new RectF(w * 0.30f, h * 0.44f, w * 0.90f, h * 0.82f), w * 0.12f, h * 0.12f, p);
                    break;
                }
                case "chat": {
                    p.setStyle(Paint.Style.FILL);
                    c.drawRoundRect(new RectF(w * 0.12f, h * 0.18f, w * 0.88f, h * 0.70f), w * 0.16f, h * 0.16f, p);
                    Path tail = new Path();
                    tail.moveTo(w * 0.28f, h * 0.68f);
                    tail.lineTo(w * 0.22f, h * 0.88f);
                    tail.lineTo(w * 0.48f, h * 0.68f);
                    tail.close();
                    c.drawPath(tail, p);
                    p.setColor(circleDark);
                    c.drawCircle(w * 0.35f, h * 0.44f, w * 0.05f, p);
                    c.drawCircle(w * 0.50f, h * 0.44f, w * 0.05f, p);
                    c.drawCircle(w * 0.65f, h * 0.44f, w * 0.05f, p);
                    break;
                }
                case "bell": {
                    p.setStyle(Paint.Style.STROKE);
                    p.setStrokeWidth(sw);
                    Path bell = new Path();
                    bell.moveTo(w * 0.22f, h * 0.66f);
                    bell.lineTo(w * 0.26f, h * 0.42f);
                    bell.quadTo(w * 0.50f, h * 0.10f, w * 0.74f, h * 0.42f);
                    bell.lineTo(w * 0.78f, h * 0.66f);
                    bell.close();
                    c.drawPath(bell, p);
                    c.drawLine(w * 0.16f, h * 0.66f, w * 0.84f, h * 0.66f, p);
                    p.setStyle(Paint.Style.FILL);
                    c.drawCircle(w * 0.50f, h * 0.79f, w * 0.08f, p);
                    break;
                }
            }
        }
        @Override public void setAlpha(int a) {}
        @Override public void setColorFilter(ColorFilter cf) {}
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    private void injectOverlayCss(WebView view) {
        String js = "(function(){"
                + "var id='mc-overlay-css';"
                + "if(!document.getElementById(id)){"
                + "var s=document.createElement('style');s.id=id;"
                + "s.textContent=':root,html,body,main,#root,[data-theme],[data-radix-popper-content-wrapper]{"
                + "--background:transparent!important;"
                + "--foreground:#f5f6fa!important;"
                + "--card:rgba(20,23,34,0.42)!important;"
                + "--card-foreground:#f5f6fa!important;"
                + "--secondary:rgba(255,255,255,0.14)!important;"
                + "--secondary-foreground:#f5f6fa!important;"
                + "--muted:rgba(255,255,255,0.10)!important;"
                + "--muted-foreground:#cbd2e1!important;"
                + "--popover:rgba(20,23,34,0.92)!important;"
                + "--popover-foreground:#f5f6fa!important;"
                + "--bubble:rgba(255,255,255,0.92)!important;"
                + "--bubble-foreground:#1e2230!important;"
                + "--bubble-art:#ffffff!important;"
                + "--sidebar:transparent!important;"
                + "background:transparent!important;"
                + "background-color:transparent!important;}"
                + "[data-testid=\"splash\"],header.sticky,nav[aria-label=\"Alt menü\"],nav[aria-label=\"Üst menü\"],aside{display:none!important;}"
                + "body{padding-top:0!important;padding-bottom:6px!important;color:#f5f6fa!important;}"
                + "main{padding-top:4px!important;padding-bottom:8px!important;background:transparent!important;}"
                + "nav[aria-label=\"Oyun bölümleri\"],ul[aria-label=\"Oyunlar\"]{display:none!important;}"
                + "header[data-testid=\"game-header\"]{margin-bottom:8px!important;}"
                + "header[data-testid=\"game-header\"]>div{display:flex!important;align-items:center!important;gap:12px!important;padding:12px!important;}"
                + "header[data-testid=\"game-header\"]>div>img,header[data-testid=\"game-header\"]>div>span[aria-hidden=\"true\"]{width:44px!important;height:44px!important;flex-shrink:0!important;}"
                + "header[data-testid=\"game-header\"] h1{margin:0!important;font-size:20px!important;line-height:1.2!important;}"
                + "header[data-testid=\"game-header\"]>div>a,header[data-testid=\"game-header\"]>div>div{display:none!important;}';"
                + "document.head.appendChild(s);}"
                + "if(!window.__mcBubbleGuard){"
                + "window.__mcBubbleGuard=true;"
                + "document.addEventListener('click',function(e){"
                + "var t=e.target;"
                + "var a=t&&t.closest?t.closest('a[href]'):null;"
                + "if(!a)return;"
                + "try{"
                + "var u=new URL(a.getAttribute('href'),location.origin);"
                + "if(u.origin!==location.origin){e.preventDefault();e.stopPropagation();return;}"
                + "var p=u.pathname||'';"
                + "var ok=(p==='/mesajlar'||p.indexOf('/mesajlar/')===0)"
                + "||(p==='/oyun-odalari'||p.indexOf('/oda/')===0)"
                + "||(p==='/oyunlar'||p==='/bildirimler')"
                + "||(p==='/topluluk'||p.indexOf('/topluluk/')===0||p==='/topluluklar');"
                + "if(!ok){e.preventDefault();e.stopPropagation();}"
                + "}catch(err){}"
                + "},true);}"
                + "})();";
        view.evaluateJavascript(js, null);
    }

    private String withBubbleParam(String path) {
        if (path.contains("baloncuk=1")) return path;
        return path + (path.contains("?") ? "&" : "?") + "baloncuk=1";
    }

    private void openPanel() {
        if (panelRoot != null || appVisible) return;
        bubble.setVisibility(View.GONE);
        circleTabs.clear();

        // Boş alana dokununca panel kapanır
        panelRoot = new FrameLayout(this);
        panelRoot.setBackgroundColor(0x14000000);
        panelRoot.setOnClickListener(v -> closePanel());

        int totalW = Math.max(dp(300), width() - dp(20));
        int totalH = Math.max(dp(260), (int) (height() * 0.76));

        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setGravity(Gravity.CENTER_HORIZONTAL);
        container.setOnClickListener(v -> {});

        // Üstte 5 yuvarlak ikon: Ekran videosu + 4 sekme
        HorizontalScrollView topScroll = new HorizontalScrollView(this);
        topScroll.setHorizontalScrollBarEnabled(false);
        LinearLayout topRow = new LinearLayout(this);
        topRow.setOrientation(LinearLayout.HORIZONTAL);
        topRow.setGravity(Gravity.CENTER_VERTICAL);
        topRow.setPadding(dp(4), dp(2), dp(4), dp(2));

        recordButton = makeCircleButton(recording ? "Video kaydını durdur" : "Ekran videosu kaydet", "record", this::toggleRecording);
        LinearLayout.LayoutParams recLp = new LinearLayout.LayoutParams(dp(42), dp(42));
        recLp.leftMargin = dp(4);
        recLp.rightMargin = dp(4);
        topRow.addView(recordButton, recLp);
        updateRecordButton();

        addCircleTab(topRow, "rooms", "Canlı oyun odaları", "rooms", "/oyun-odalari");
        addCircleTab(topRow, "gamechat", "Oyun sohbeti", "gamechat", "/oyunlar?sekme=sohbet");
        addCircleTab(topRow, "chat", "Sohbet", "chat", "/mesajlar");
        addCircleTab(topRow, "bell", "Bildirimler", "bell", "/bildirimler");

        topScroll.addView(topRow);
        LinearLayout.LayoutParams topLp = new LinearLayout.LayoutParams(-2, dp(48));
        topLp.bottomMargin = dp(8);
        container.addView(topScroll, topLp);

        // Tek, köşeleri yuvarlak ve şeffaf kart
        FrameLayout card = new FrameLayout(this);
        card.setBackground(cardSurface(0x66181b26, 20, 0x33ffffff));
        card.setClipToOutline(true);

        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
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
                return !isAllowedInBubble(request.getUrl());
            }
            @Override public void onPageCommitVisible(WebView view, String url) {
                injectOverlayCss(view);
            }
            @Override public void onPageFinished(WebView view, String url) {
                injectOverlayCss(view);
                MAIN.postDelayed(() -> {
                    if (web != null) injectOverlayCss(web);
                }, 350);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame())
                    Toast.makeText(FloatingBubbleService.this, "Panel yüklenemedi. İnternet bağlantını kontrol et.", Toast.LENGTH_LONG).show();
            }
        });
        card.addView(web, new FrameLayout.LayoutParams(-1, -1));
        container.addView(card, new LinearLayout.LayoutParams(-1, 0, 1));

        FrameLayout.LayoutParams containerLp = new FrameLayout.LayoutParams(totalW, totalH, Gravity.CENTER);
        panelRoot.addView(container, containerLp);

        panelParams = layout(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, 0);
        panelParams.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        windows.addView(panelRoot, panelParams);

        if (currentPath.startsWith("/oyunlar")) load(gameChatPath());
        else load(currentPath);

        panelRoot.setFocusableInTouchMode(true);
        panelRoot.setOnKeyListener((v, keyCode, event) -> {
            if (keyCode != KeyEvent.KEYCODE_BACK) return false;
            if (event.getAction() == KeyEvent.ACTION_UP) closePanel();
            return true;
        });
        panelRoot.requestFocus();
    }

    private void toggleRecording() {
        if (recording) {
            stopRecording();
        } else {
            closePanel();
            Intent i = new Intent(this, CapturePermissionActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            i.putExtra("mode", "record");
            startActivity(i);
        }
    }

    private void startCapture(int resultCode, Intent data) {
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        if (mpm == null) return;
        releaseProjection();
        try {
            projection = mpm.getMediaProjection(resultCode, data);
        } catch (RuntimeException e) {
            Toast.makeText(this, "Ekran kaydı izni alınamadı: " + e.getMessage(), Toast.LENGTH_LONG).show();
            return;
        }
        if (projection == null) return;
        projection.registerCallback(new MediaProjection.Callback() {
            @Override public void onStop() {
                MAIN.post(() -> {
                    if (recording) stopRecording();
                    else releaseProjection();
                });
            }
        }, MAIN);
        MAIN.postDelayed(this::beginVideoRecording, 250);
    }

    private void beginVideoRecording() {
        try {
            DisplayMetrics dm = getResources().getDisplayMetrics();
            int rawW = width();
            int rawH = height();
            if (rawW <= 0 || rawH <= 0) return;

            float maxSide = 1280f;
            float scale = Math.min(1f, maxSide / Math.max(rawW, rawH));
            int w = Math.max(2, Math.round(rawW * scale) & ~1);
            int h = Math.max(2, Math.round(rawH * scale) & ~1);

            File dir = new File(getCacheDir(), "recordings");
            if (!dir.exists()) dir.mkdirs();
            String name = "MarkChat_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date()) + ".mp4";
            pendingVideoFile = new File(dir, name);

            recorder = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(this) : new MediaRecorder();
            recorder.setVideoSource(MediaRecorder.VideoSource.SURFACE);
            recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            recorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264);
            recorder.setVideoEncodingBitRate(4 * 1000 * 1000);
            recorder.setVideoFrameRate(30);
            recorder.setVideoSize(w, h);
            recorder.setOutputFile(pendingVideoFile.getAbsolutePath());
            recorder.prepare();

            virtualDisplay = projection.createVirtualDisplay(
                    "MarkChatRecord", w, h, dm.densityDpi,
                    DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                    recorder.getSurface(), null, MAIN);
            recorder.start();
            recording = true;
            updateRecordButton();
            ensureForeground(true);
            Toast.makeText(this, "Ekran kaydı başladı.", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(this, "Kayıt başlatılamadı: " + e.getMessage(), Toast.LENGTH_LONG).show();
            stopRecording();
        }
    }

    private void stopRecording() {
        if (!recording && recorder == null) return;
        recording = false;
        updateRecordButton();
        File file = pendingVideoFile;
        pendingVideoFile = null;
        try {
            if (recorder != null) {
                recorder.stop();
                recorder.release();
            }
        } catch (RuntimeException ignored) {}
        recorder = null;
        releaseProjection();
        ensureForeground(false);

        if (file != null && file.exists() && file.length() > 0) {
            saveVideoToGallery(file);
        }
    }

    private void saveVideoToGallery(File file) {
        new Thread(() -> {
            try {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Video.Media.DISPLAY_NAME, file.getName());
                values.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
                if (Build.VERSION.SDK_INT >= 29) {
                    values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/MarkChat");
                    values.put(MediaStore.Video.Media.IS_PENDING, 1);
                }
                Uri uri = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return;
                try (FileInputStream in = new FileInputStream(file);
                     OutputStream out = getContentResolver().openOutputStream(uri)) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                }
                if (Build.VERSION.SDK_INT >= 29) {
                    values.clear();
                    values.put(MediaStore.Video.Media.IS_PENDING, 0);
                    getContentResolver().update(uri, values, null, null);
                }
                file.delete();
                MAIN.post(() -> Toast.makeText(this, "Ekran videosu galeriye kaydedildi.", Toast.LENGTH_SHORT).show());
            } catch (Exception e) {
                MAIN.post(() -> Toast.makeText(this, "Video kaydedilemedi: " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    private void releaseProjection() {
        if (virtualDisplay != null) { virtualDisplay.release(); virtualDisplay = null; }
        if (projection != null) { projection.stop(); projection = null; }
    }

    private void load(String path) {
        currentPath = path;
        updateActiveTab();
        if (web != null) web.loadUrl(BuildConfig.MARKCHAT_SITE_URL + withBubbleParam(path));
    }

    private void update(View view, WindowManager.LayoutParams p) {
        try { windows.updateViewLayout(view, p); } catch (RuntimeException e) { stopSelf(); }
    }

    private void closePanel() {
        if (panelRoot == null) return;
        if (web != null) {
            web.stopLoading();
            if (web.getParent() instanceof ViewGroup) ((ViewGroup) web.getParent()).removeView(web);
            web.removeAllViews();
            web.destroy();
            web = null;
        }
        remove(panelRoot);
        panelRoot = null;
        if (bubble != null && !appVisible) bubble.setVisibility(View.VISIBLE);
    }

    private void remove(View view) {
        if (view != null && windows != null)
            try { windows.removeView(view); } catch (IllegalArgumentException ignored) {}
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        boolean reopen = panelRoot != null;
        closePanel();
        if (bubble != null) {
            int size = dp(50);
            bubbleParams.x = OverlayPosition.edge(bubbleParams.x, width(), size);
            bubbleParams.y = OverlayPosition.clamp(bubbleParams.y, height(), size);
            update(bubble, bubbleParams);
        }
        if (reopen && !appVisible) openPanel();
    }

    @Override public void onDestroy() {
        if (active.get() == this) active = new WeakReference<>(null);
        stopRecording();
        releaseProjection();
        closePanel();
        remove(bubble);
        bubble = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
