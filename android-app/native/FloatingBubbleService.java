package live.markchat.app;

import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.IBinder;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.*;

/** User-started overlay; private to this APK, no token/JavaScript bridge. */
public class FloatingBubbleService extends Service {
    private static final String CHANNEL = "markchat_bubble";
    private static final int NOTICE = 71;
    private WindowManager windows;
    private ImageView bubble;
    private LinearLayout panel;
    private WebView web;
    private WindowManager.LayoutParams bubbleParams;
    private WindowManager.LayoutParams panelParams;
    private final int base = Color.rgb(35,37,50);
    private final int orange = Color.rgb(255,65,29);
    private String currentPath = "/oyun-odalari";

    @Override public IBinder onBind(Intent intent) { return null; }
    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
        if (!Settings.canDrawOverlays(this)) { stopSelf(); return START_NOT_STICKY; }
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (android.os.Build.VERSION.SDK_INT >= 26)
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Yüzen baloncuk", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, FloatingBubbleService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder builder = android.os.Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        Notification notification = builder
            .setSmallIcon(R.drawable.bubble_notification).setContentTitle("MarkChat baloncuk açık")
            .setContentText("Logoya dokunarak sohbet panelini aç.").setContentIntent(open)
            .setOngoing(true).addAction(new Notification.Action.Builder(null, "Kapat", stop).build()).build();
        try {
            if (android.os.Build.VERSION.SDK_INT >= 34)
                startForeground(NOTICE, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            else startForeground(NOTICE, notification);
            if (bubble == null) createBubble();
        } catch (RuntimeException e) { stopSelf(); }
        return START_NOT_STICKY;
    }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private int width() {
        return android.os.Build.VERSION.SDK_INT >= 30 ? windows.getCurrentWindowMetrics().getBounds().width()
            : getResources().getDisplayMetrics().widthPixels;
    }
    private int height() {
        return android.os.Build.VERSION.SDK_INT >= 30 ? windows.getCurrentWindowMetrics().getBounds().height()
            : getResources().getDisplayMetrics().heightPixels;
    }
    private GradientDrawable surface(int color, int radius) {
        GradientDrawable d = new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(radius)); return d;
    }
    private WindowManager.LayoutParams layout(int w, int h, int flags) {
        int type = android.os.Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w,h,type, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        return p;
    }
    private void createBubble() {
        windows = getSystemService(WindowManager.class);
        bubble = new ImageView(this);
        bubble.setImageResource(R.mipmap.ic_launcher);
        bubble.setContentDescription("MarkChat sohbet panelini aç");
        bubble.setBackground(surface(orange, 100)); bubble.setClipToOutline(true);
        bubble.setAlpha(.72f);
        bubbleParams = layout(dp(56),dp(56),WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        bubbleParams.x = OverlayPosition.edge(width(),width(),dp(56));
        bubbleParams.y = OverlayPosition.clamp(dp(160),height(),dp(56));
        bubble.setOnClickListener(v -> openPanel());
        bubble.setOnTouchListener(new View.OnTouchListener() {
            float sx, sy; int x,y; boolean dragged;
            public boolean onTouch(View v, android.view.MotionEvent event) {
                switch(event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        sx=event.getRawX(); sy=event.getRawY(); x=bubbleParams.x; y=bubbleParams.y; dragged=false; return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx=event.getRawX()-sx, dy=event.getRawY()-sy;
                        if (Math.hypot(dx,dy)>ViewConfiguration.get(FloatingBubbleService.this).getScaledTouchSlop()) dragged=true;
                        if (dragged) {
                            bubbleParams.x=OverlayPosition.clamp(x+(int)dx,width(),dp(56));
                            bubbleParams.y=OverlayPosition.clamp(y+(int)dy,height(),dp(56));
                            update(bubble,bubbleParams);
                        } return true;
                    case MotionEvent.ACTION_UP:
                        if (!dragged) v.performClick();
                        else { bubbleParams.x=OverlayPosition.edge(bubbleParams.x,width(),dp(56)); update(bubble,bubbleParams); }
                        return true;
                    case MotionEvent.ACTION_CANCEL: return true;
                    default: return false;
                }
            }
        });
        windows.addView(bubble,bubbleParams);
    }
    private Button button(String label, Runnable action) {
        Button b = new Button(this); b.setText(label); b.setTextColor(Color.WHITE);
        b.setTextSize(12); b.setAllCaps(false); b.setMinWidth(0); b.setMinimumWidth(0);
        b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(base));
        b.setOnClickListener(v -> action.run()); return b;
    }
    private void openPanel() {
        if (panel != null) return;
        bubble.setVisibility(View.GONE);
        panel = new LinearLayout(this); panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(6),dp(6),dp(6),dp(6)); panel.setBackground(surface(0xf2232532,16));
        HorizontalScrollView scroll = new HorizontalScrollView(this);
        LinearLayout tabs = new LinearLayout(this);
        tabs.addView(button("Canlı Oyun Odaları", () -> load("/oyun-odalari")));
        tabs.addView(button("Oyun Sohbeti", () -> load("/oyunlar?sekme=sohbet")));
        tabs.addView(button("Sohbet", () -> load("/mesajlar?tur=arkadaslar")));
        tabs.addView(button("Bildirimler", () -> load("/bildirimler")));
        tabs.addView(button("Minecraft", () -> load("/oyunlar?oyun=minecraft&sekme=sohbet")));
        tabs.addView(button("Küçült", this::closePanel));
        tabs.addView(button("Kapat", this::stopSelf));
        scroll.addView(tabs); panel.addView(scroll,new LinearLayout.LayoutParams(-1,dp(48)));
        LinearLayout body = new LinearLayout(this);
        LinearLayout left = new LinearLayout(this); left.setOrientation(LinearLayout.VERTICAL);
        left.addView(button("Canlı\nOdalar", () -> load("/oyun-odalari")));
        left.addView(button("MarkChat’e\nDön", this::openApp));
        left.addView(button("Küçült", this::closePanel));
        body.addView(left,new LinearLayout.LayoutParams(dp(76),-1));
        web = new WebView(this); web.setBackgroundColor(base);
        WebSettings settings = web.getSettings(); settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString()+" MarkChatApp");
        CookieManager.getInstance().setAcceptCookie(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // Private chats stay within the signed-in website; outside links never open over a game.
                android.net.Uri uri=request.getUrl();
                android.net.Uri site = android.net.Uri.parse(BuildConfig.MARKCHAT_SITE_URL);
                return !"https".equals(uri.getScheme()) || !site.getHost().equals(uri.getHost()) || site.getPort() != uri.getPort();
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) Toast.makeText(FloatingBubbleService.this,"Panel yüklenemedi. İnternet bağlantını kontrol edip sekmeye tekrar dokun.",Toast.LENGTH_LONG).show();
            }
        });
        body.addView(web,new LinearLayout.LayoutParams(0,-1,1));
        ScrollView rightScroll = new ScrollView(this);
        LinearLayout right = new LinearLayout(this); right.setOrientation(LinearLayout.VERTICAL);
        right.addView(button("Kişisel\nSohbetler", () -> load("/mesajlar?tur=arkadaslar")));
        right.addView(button("Topluluk\nSohbetleri", () -> load("/mesajlar?tur=topluluklar")));
        right.addView(button("Grup\nSohbetleri", () -> load("/mesajlar?tur=gruplar")));
        rightScroll.addView(right); body.addView(rightScroll,new LinearLayout.LayoutParams(dp(86),-1));
        panel.addView(body,new LinearLayout.LayoutParams(-1,0,1));
        panelParams=layout(Math.max(dp(280),width()-dp(24)), Math.max(dp(240),(int)(height()*.80)),0);
        panelParams.width=Math.min(panelParams.width,width()); panelParams.height=Math.min(panelParams.height,height());
        panelParams.x=(width()-panelParams.width)/2; panelParams.y=(height()-panelParams.height)/2;
        panelParams.softInputMode=WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE;
        windows.addView(panel,panelParams); load(currentPath);
        panel.setFocusableInTouchMode(true);
        panel.setOnKeyListener((v, keyCode, event) -> {
            if (keyCode != KeyEvent.KEYCODE_BACK) return false;
            if (event.getAction() == KeyEvent.ACTION_UP) closePanel();
            return true;
        });
        panel.requestFocus();
    }
    private void load(String path) { currentPath=path; if (web != null) web.loadUrl(BuildConfig.MARKCHAT_SITE_URL+path); }
    private void openApp() {
        startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_REORDER_TO_FRONT));
        closePanel();
    }
    private void update(View view, WindowManager.LayoutParams p) {
        try { windows.updateViewLayout(view,p); } catch (RuntimeException e) { stopSelf(); }
    }
    private void closePanel() {
        if (panel == null) return;
        if (web != null) {
            web.stopLoading();
            if (web.getParent() instanceof ViewGroup) ((ViewGroup) web.getParent()).removeView(web);
            web.removeAllViews(); web.destroy(); web=null;
        }
        remove(panel); panel=null;
        if (bubble != null) bubble.setVisibility(View.VISIBLE);
    }
    private void remove(View view) { if (view != null && windows != null) try { windows.removeView(view); } catch (IllegalArgumentException ignored) {} }
    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        boolean reopen=panel != null; closePanel();
        if (bubble != null) {
            bubbleParams.x=OverlayPosition.edge(bubbleParams.x,width(),dp(56));
            bubbleParams.y=OverlayPosition.clamp(bubbleParams.y,height(),dp(56)); update(bubble,bubbleParams);
        }
        if (reopen) openPanel();
    }
    @Override public void onDestroy() { closePanel(); remove(bubble); bubble=null; stopForeground(STOP_FOREGROUND_REMOVE); super.onDestroy(); }
}