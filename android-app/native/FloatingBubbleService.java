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
import android.text.TextUtils;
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

/** User-started overlay with 3-part translucent layout, working screenshot and screen recording. */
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
    private String currentPath = "/oyun-odalari";
    private final List<TabItem> tabItems = new ArrayList<>();

    private MediaProjection projection;
    private VirtualDisplay virtualDisplay;
    private MediaRecorder recorder;
    private ImageReader imageReader;
    private File pendingVideoFile;
    private boolean recording = false;
    private TextView recordLabel;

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
        bubble.setAlpha(0.78f);
        if (appVisible) bubble.setVisibility(View.GONE);
        int size = dp(52);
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
        box.setPadding(dp(10), dp(6), dp(10), dp(2));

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

    private View makeActionIcon(String label, Drawable icon, boolean isRecord, Runnable action) {
        LinearLayout item = new LinearLayout(this);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setGravity(Gravity.CENTER_HORIZONTAL);
        item.setPadding(dp(4), dp(8), dp(4), dp(8));

        ImageView iv = new ImageView(this);
        iv.setImageDrawable(icon);
        item.addView(iv, new LinearLayout.LayoutParams(dp(40), dp(40)));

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
        if (isRecord) recordLabel = tv;

        item.setOnClickListener(v -> action.run());
        return item;
    }

    private View makeRightItem(String label, Runnable action) {
        LinearLayout item = new LinearLayout(this);
        item.setOrientation(LinearLayout.VERTICAL);
        item.setGravity(Gravity.CENTER_HORIZONTAL);
        item.setPadding(dp(4), dp(6), dp(4), dp(6));

        ImageView iv = new ImageView(this);
        iv.setImageResource(R.mipmap.ic_launcher);
        iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        iv.setBackground(surface(orange, 100));
        iv.setClipToOutline(true);
        item.addView(iv, new LinearLayout.LayoutParams(dp(40), dp(40)));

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
                + "s.textContent='header,nav[aria-label=\"Alt menü\"],nav[aria-label=\"Üst menü\"],aside{display:none!important;}"
                + "html,body,main,#root,[data-radix-popper-content-wrapper]{background:transparent!important;background-color:transparent!important;}"
                + "body{padding-top:0!important;padding-bottom:8px!important;}"
                + "main{padding-top:4px!important;padding-bottom:10px!important;}';"
                + "document.head.appendChild(s);}})();";
        view.evaluateJavascript(js, null);
    }

    private void openPanel() {
        if (panelRoot != null || appVisible) return;
        bubble.setVisibility(View.GONE);
        tabItems.clear();

        // Fullscreen transparent scrim: tapping empty area outside the 3 floating cards closes panel
        panelRoot = new FrameLayout(this);
        panelRoot.setBackgroundColor(0x33000000);
        panelRoot.setOnClickListener(v -> closePanel());

        int totalW = Math.max(dp(300), width() - dp(16));
        int totalH = Math.max(dp(230), (int) (height() * 0.76));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setOnClickListener(v -> {}); // keep clicks inside the panel open

        // 1) Left separate translucent pill bar
        ScrollView leftScroll = new ScrollView(this);
        leftScroll.setVerticalScrollBarEnabled(false);
        leftScroll.setBackground(surface(0xd91e2130, 18));
        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        left.setGravity(Gravity.CENTER_HORIZONTAL);
        left.setPadding(dp(2), dp(8), dp(2), dp(8));
        left.addView(makeActionIcon("Canlı O..", roomIcon(), false, () -> load("/oyun-odalari")));
        left.addView(makeActionIcon(recording ? "Durdur" : "Ekran K..", recordIcon(), true, this::toggleRecording));
        left.addView(makeActionIcon("Ekran F..", screenshotIcon(), false, () -> requestCapture("screenshot")));
        leftScroll.addView(left);
        LinearLayout.LayoutParams leftLp = new LinearLayout.LayoutParams(dp(64), -1);
        leftLp.rightMargin = dp(8);
        row.addView(leftScroll, leftLp);

        // 2) Center separate translucent rounded card (NO – or × buttons)
        LinearLayout center = new LinearLayout(this);
        center.setOrientation(LinearLayout.VERTICAL);
        center.setBackground(surface(0xb81e2130, 18));
        center.setPadding(dp(6), dp(4), dp(6), dp(6));

        HorizontalScrollView scroll = new HorizontalScrollView(this);
        scroll.setHorizontalScrollBarEnabled(false);
        LinearLayout tabs = new LinearLayout(this);
        tabs.setOrientation(LinearLayout.HORIZONTAL);
        tabs.setGravity(Gravity.CENTER_VERTICAL);
        tabs.addView(makeTopTab("Canlı Oyun Odaları", "/oyun-odalari"));
        tabs.addView(makeTopTab("Oyun Sohbeti", "/oyunlar?sekme=sohbet"));
        tabs.addView(makeTopTab("Bildirimler", "/bildirimler"));
        tabs.addView(makeTopTab("Minecraft", "/oyunlar?oyun=minecraft&sekme=sohbet"));
        scroll.addView(tabs);
        center.addView(scroll, new LinearLayout.LayoutParams(-1, dp(40)));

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
        center.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        row.addView(center, new LinearLayout.LayoutParams(0, -1, 1));

        // 3) Right separate translucent pill bar (shuffled shortcuts)
        ScrollView rightScroll = new ScrollView(this);
        rightScroll.setVerticalScrollBarEnabled(false);
        rightScroll.setBackground(surface(0xd91e2130, 18));
        LinearLayout right = new LinearLayout(this);
        right.setOrientation(LinearLayout.VERTICAL);
        right.setGravity(Gravity.CENTER_HORIZONTAL);
        right.setPadding(dp(2), dp(8), dp(2), dp(8));

        List<String[]> shortcuts = new ArrayList<>();
        shortcuts.add(new String[]{"Sohbet", "/mesajlar?tur=arkadaslar"});
        shortcuts.add(new String[]{"Topluluk", "/mesajlar?tur=topluluklar"});
        shortcuts.add(new String[]{"Grup", "/mesajlar?tur=gruplar"});
        shortcuts.add(new String[]{"Oyun", "/oyunlar?sekme=sohbet"});
        Collections.shuffle(shortcuts);
        for (String[] sc : shortcuts) {
            final String path = sc[1];
            right.addView(makeRightItem(sc[0], () -> load(path)));
        }
        rightScroll.addView(right);
        LinearLayout.LayoutParams rightLp = new LinearLayout.LayoutParams(dp(64), -1);
        rightLp.leftMargin = dp(8);
        row.addView(rightScroll, rightLp);

        FrameLayout.LayoutParams rowLp = new FrameLayout.LayoutParams(totalW, totalH, Gravity.CENTER);
        panelRoot.addView(row, rowLp);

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
            if (recordLabel != null) recordLabel.setText("Durdur");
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
        if (recordLabel != null) recordLabel.setText("Ekran K..");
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
        if (web != null) web.loadUrl(BuildConfig.MARKCHAT_SITE_URL + path);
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
            int size = dp(52);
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
