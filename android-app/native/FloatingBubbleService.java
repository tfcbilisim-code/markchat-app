package live.markchat.app;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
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
import java.nio.ByteBuffer;
import java.text.SimpleDateFormat;
import java.util.*;

/** User-started overlay with floating circular icon tabs, translucent card, screenshot and screen recording. */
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
    private FrameLayout panelRoot;
    private WebView web;
    private WindowManager.LayoutParams bubbleParams;
    private WindowManager.LayoutParams panelParams;
    private final int orange = Color.rgb(255, 65, 29);
    private final int circleDark = 0xd6262a3a;
    private final int recRed = Color.rgb(220, 38, 38);
    private String currentPath = "/mesajlar";
    private final List<CircleTab> circleTabs = new ArrayList<>();

    private MediaProjection projection;
    private VirtualDisplay virtualDisplay;
    private MediaRecorder recorder;
    private ImageReader imageReader;
    private File pendingVideoFile;
    private boolean recording = false;
    private ImageView recordButton;

    private static class CircleTab {
        final String path;
        final ImageView button;
        CircleTab(String path, ImageView button) {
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
        ensureForeground(false);

        if (bubble == null) createBubble();
        syncVisibility();

        if (intent != null && "capture_granted".equals(intent.getAction())) {
            String mode = intent.getStringExtra("mode");
            int code = intent.getIntExtra("resultCode", Activity.RESULT_CANCELED);
            Intent data = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra("data", Intent.class)
                    : intent.getParcelableExtra("data");
            if (data != null) {
                startCapture(mode, code, data);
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
                .setContentTitle(recording ? "Ekran kaydediliyor..." : "MarkChat baloncuk açık")
                .setContentText(recording ? "Durdurmak için paneli aç veya Kapat'a bas." : "Uygulamadan çıkınca logoya dokunarak aç.")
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

    private void addCircleTab(LinearLayout row, String description, String iconKind, String path) {
        ImageView btn = makeCircleButton(description, iconKind, () -> load(path));
        circleTabs.add(new CircleTab(path, btn));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(42), dp(42));
        lp.leftMargin = dp(4);
        lp.rightMargin = dp(4);
        row.addView(btn, lp);
    }

    private void updateActiveTab() {
        for (CircleTab t : circleTabs) {
            boolean activeTab = t.path.equals(currentPath);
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
            p.setColor(Color.argb(235, 255, 255, 255));
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);

            switch (kind) {
                case "settings": {
                    p.setStyle(Paint.Style.STROKE);
                    p.setStrokeWidth(sw);
                    c.drawCircle(w * 0.5f, h * 0.5f, w * 0.24f, p);
                    for (int i = 0; i < 8; i++) {
                        double a = i * Math.PI / 4.0;
                        float x1 = (float) (w * 0.5f + Math.cos(a) * w * 0.30f);
                        float y1 = (float) (h * 0.5f + Math.sin(a) * h * 0.30f);
                        float x2 = (float) (w * 0.5f + Math.cos(a) * w * 0.43f);
                        float y2 = (float) (h * 0.5f + Math.sin(a) * h * 0.43f);
                        c.drawLine(x1, y1, x2, y2, p);
                    }
                    break;
                }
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
                case "screenshot": {
                    p.setStyle(Paint.Style.STROKE);
                    p.setStrokeWidth(sw);
                    c.drawRoundRect(new RectF(w * 0.10f, h * 0.26f, w * 0.90f, h * 0.78f), w * 0.12f, h * 0.12f, p);
                    c.drawCircle(w * 0.50f, h * 0.52f, w * 0.14f, p);
                    p.setStyle(Paint.Style.FILL);
                    c.drawRoundRect(new RectF(w * 0.34f, h * 0.17f, w * 0.66f, h * 0.27f), w * 0.05f, h * 0.05f, p);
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
                case "minecraft": {
                    p.setStyle(Paint.Style.FILL);
                    c.drawRect(w * 0.18f, h * 0.18f, w * 0.82f, h * 0.82f, p);
                    p.setColor(circleDark);
                    c.drawRect(w * 0.28f, h * 0.30f, w * 0.43f, h * 0.45f, p);
                    c.drawRect(w * 0.57f, h * 0.30f, w * 0.72f, h * 0.45f, p);
                    c.drawRect(w * 0.42f, h * 0.46f, w * 0.58f, h * 0.66f, p);
                    c.drawRect(w * 0.34f, h * 0.56f, w * 0.42f, h * 0.74f, p);
                    c.drawRect(w * 0.58f, h * 0.56f, w * 0.66f, h * 0.74f, p);
                    break;
                }
            }
        }
        @Override public void setAlpha(int a) {}
        @Override public void setColorFilter(ColorFilter cf) {}
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    private void injectOverlayCss(WebView view) {
        String js = "(function(){var id='mc-overlay-css';if(!document.getElementById(id)){"
                + "var s=document.createElement('style');s.id=id;"
                + "s.textContent='[data-testid=\"splash\"],header,nav[aria-label=\"Alt menü\"],nav[aria-label=\"Üst menü\"],aside{display:none!important;}"
                + "html,body,main,#root,[data-radix-popper-content-wrapper]{background:transparent!important;background-color:transparent!important;}"
                + "body{padding-top:0!important;padding-bottom:6px!important;}"
                + "main{padding-top:4px!important;padding-bottom:8px!important;}';"
                + "document.head.appendChild(s);}})();";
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
        panelRoot.setBackgroundColor(0x22000000);
        panelRoot.setOnClickListener(v -> closePanel());

        int totalW = Math.max(dp(300), width() - dp(20));
        int totalH = Math.max(dp(260), (int) (height() * 0.76));

        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setGravity(Gravity.CENTER_HORIZONTAL);
        container.setOnClickListener(v -> {});

        // Üstte yüzen ayrı yuvarlak ikonlar (2. fotoğraftaki düzen)
        HorizontalScrollView topScroll = new HorizontalScrollView(this);
        topScroll.setHorizontalScrollBarEnabled(false);
        LinearLayout topRow = new LinearLayout(this);
        topRow.setOrientation(LinearLayout.HORIZONTAL);
        topRow.setGravity(Gravity.CENTER_VERTICAL);
        topRow.setPadding(dp(4), dp(2), dp(4), dp(2));

        addCircleTab(topRow, "Ayarlar", "settings", "/ayarlar");

        recordButton = makeCircleButton(recording ? "Kaydı durdur" : "Ekran kaydı", "record", this::toggleRecording);
        LinearLayout.LayoutParams recLp = new LinearLayout.LayoutParams(dp(42), dp(42));
        recLp.leftMargin = dp(4);
        recLp.rightMargin = dp(4);
        topRow.addView(recordButton, recLp);
        updateRecordButton();

        ImageView shotButton = makeCircleButton("Ekran fotoğrafı", "screenshot", () -> requestCapture("screenshot"));
        LinearLayout.LayoutParams shotLp = new LinearLayout.LayoutParams(dp(42), dp(42));
        shotLp.leftMargin = dp(4);
        shotLp.rightMargin = dp(4);
        topRow.addView(shotButton, shotLp);

        addCircleTab(topRow, "Canlı oyun odaları", "rooms", "/oyun-odalari");
        addCircleTab(topRow, "Oyun sohbeti", "gamechat", "/oyunlar?sekme=sohbet");
        addCircleTab(topRow, "Sohbet", "chat", "/mesajlar");
        addCircleTab(topRow, "Bildirimler", "bell", "/bildirimler");
        addCircleTab(topRow, "Minecraft", "minecraft", "/oyunlar?oyun=minecraft&sekme=sohbet");

        topScroll.addView(topRow);
        LinearLayout.LayoutParams topLp = new LinearLayout.LayoutParams(-2, dp(48));
        topLp.bottomMargin = dp(8);
        container.addView(topScroll, topLp);

        // Tek, köşeleri yuvarlak ve yarı saydam kart (– ve × tuşları yok)
        FrameLayout card = new FrameLayout(this);
        card.setBackground(cardSurface(0x88181b26, 20, 0x2bffffff));
        card.setClipToOutline(true);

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
                Uri uri = request.getUrl();
                Uri site = Uri.parse(BuildConfig.MARKCHAT_SITE_URL);
                return !"https".equals(uri.getScheme()) || !site.getHost().equals(uri.getHost()) || site.getPort() != uri.getPort();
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

        load(currentPath);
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
            requestCapture("record");
        }
    }

    private void requestCapture(String mode) {
        closePanel();
        Intent i = new Intent(this, CapturePermissionActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        i.putExtra("mode", mode);
        startActivity(i);
    }

    private void startCapture(String mode, int resultCode, Intent data) {
        ensureForeground(true);
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        if (mpm == null) return;
        releaseProjection();
        projection = mpm.getMediaProjection(resultCode, data);
        if (projection == null) return;
        projection.registerCallback(new MediaProjection.Callback() {
            @Override public void onStop() {
                MAIN.post(() -> {
                    if (recording) stopRecording();
                    else releaseProjection();
                });
            }
        }, MAIN);

        if ("record".equals(mode)) {
            MAIN.postDelayed(this::beginVideoRecording, 250);
        } else {
            MAIN.postDelayed(this::takeScreenshot, 250);
        }
    }

    private void beginVideoRecording() {
        try {
            DisplayMetrics dm = getResources().getDisplayMetrics();
            int w = width() & ~1;
            int h = height() & ~1;
            if (w <= 0 || h <= 0) return;

            File dir = new File(getCacheDir(), "recordings");
            if (!dir.exists()) dir.mkdirs();
            String name = "MarkChat_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date()) + ".mp4";
            pendingVideoFile = new File(dir, name);

            recorder = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(this) : new MediaRecorder();
            recorder.setVideoSource(MediaRecorder.VideoSource.SURFACE);
            recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            recorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264);
            recorder.setVideoEncodingBitRate(6 * 1000 * 1000);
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
            Toast.makeText(this, "Kayıt başlatılamadı.", Toast.LENGTH_SHORT).show();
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
                MAIN.post(() -> Toast.makeText(this, "Video galeriye kaydedildi.", Toast.LENGTH_SHORT).show());
            } catch (Exception e) {
                MAIN.post(() -> Toast.makeText(this, "Video kaydedilemedi.", Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void takeScreenshot() {
        try {
            DisplayMetrics dm = getResources().getDisplayMetrics();
            int w = width();
            int h = height();
            imageReader = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 2);
            virtualDisplay = projection.createVirtualDisplay(
                    "MarkChatShot", w, h, dm.densityDpi,
                    DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                    imageReader.getSurface(), null, MAIN);
            imageReader.setOnImageAvailableListener(reader -> {
                Image img = null;
                try {
                    img = reader.acquireLatestImage();
                    if (img == null) return;
                    reader.setOnImageAvailableListener(null, null);
                    Image.Plane plane = img.getPlanes()[0];
                    ByteBuffer buffer = plane.getBuffer();
                    int pixelStride = plane.getPixelStride();
                    int rowStride = plane.getRowStride();
                    int rowPadding = rowStride - pixelStride * w;
                    Bitmap full = Bitmap.createBitmap(w + rowPadding / pixelStride, h, Bitmap.Config.ARGB_8888);
                    full.copyPixelsFromBuffer(buffer);
                    Bitmap cropped = Bitmap.createBitmap(full, 0, 0, w, h);
                    full.recycle();
                    saveImageToGallery(cropped);
                } catch (Exception e) {
                    Toast.makeText(this, "Ekran fotoğrafı alınamadı.", Toast.LENGTH_SHORT).show();
                } finally {
                    if (img != null) img.close();
                    releaseProjection();
                    ensureForeground(false);
                }
            }, MAIN);
        } catch (Exception e) {
            Toast.makeText(this, "Ekran fotoğrafı alınamadı.", Toast.LENGTH_SHORT).show();
            releaseProjection();
            ensureForeground(false);
        }
    }

    private void saveImageToGallery(Bitmap bmp) {
        new Thread(() -> {
            try {
                String name = "MarkChat_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date()) + ".png";
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                if (Build.VERSION.SDK_INT >= 29) {
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/MarkChat");
                    values.put(MediaStore.Images.Media.IS_PENDING, 1);
                }
                Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return;
                try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                    bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
                }
                if (Build.VERSION.SDK_INT >= 29) {
                    values.clear();
                    values.put(MediaStore.Images.Media.IS_PENDING, 0);
                    getContentResolver().update(uri, values, null, null);
                }
                MAIN.post(() -> Toast.makeText(this, "Ekran fotoğrafı galeriye kaydedildi.", Toast.LENGTH_SHORT).show());
            } catch (Exception e) {
                MAIN.post(() -> Toast.makeText(this, "Fotoğraf kaydedilemedi.", Toast.LENGTH_SHORT).show());
            } finally {
                bmp.recycle();
            }
        }).start();
    }

    private void releaseProjection() {
        if (virtualDisplay != null) { virtualDisplay.release(); virtualDisplay = null; }
        if (imageReader != null) { imageReader.close(); imageReader = null; }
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
