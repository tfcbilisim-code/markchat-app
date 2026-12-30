#!/usr/bin/env bash
# Builds the MarkChat Android app: a native shell (own window, no browser bar)
# that loads the live site, so site updates need no new APK.
# Needs: Node 20+, JDK 21, Android SDK (ANDROID_HOME). Output: $OUT (default ./MarkChat.apk)
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${WORK:-${RUNNER_TEMP:-/tmp}/markchat-android}"
OUT="${OUT:-$REPO/MarkChat.apk}"
SITE_URL="${SITE_URL:-https://mark-chat.live}"
APP_ID="live.markchat.app"
COLOR="#14151B"
VERSION_CODE="${VERSION_CODE:-1}"
STORE_PASS="${ANDROID_KEYSTORE_PASSWORD:-markchat-local}"

rm -rf "$WORK" && mkdir -p "$WORK/www" && cd "$WORK"

cat > package.json <<JSON
{ "name": "markchat-android", "private": true, "version": "1.0.0" }
JSON
cp "$REPO/public/icon-192.png" www/icon.png
cat > www/index.html <<HTML
<!doctype html><meta charset="utf-8"><title>MarkChat</title><body style="background:$COLOR"></body>
HTML
cat > www/offline.html <<'HTML'
<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
  <title>MarkChat</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    :root {
      --bg: #14151B;
      --fg: #f7f7f8;
      --muted: #b7bac6;
      --border: #3a3d4f;
      --primary: #FF411D;
    }
    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--fg);
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      overflow: hidden;
    }
    body { display: flex; flex-direction: column; }

    /* Gerçek üst çubuk */
    header {
      position: sticky; top: 0; z-index: 40;
      background: var(--bg);
      box-shadow: 0 2px 10px rgba(0,0,0,.32);
      padding-top: env(safe-area-inset-top);
      flex-shrink: 0;
    }
    .topbar {
      height: 64px;
      display: grid;
      grid-template-columns: auto minmax(0,1fr) auto;
      align-items: center;
      gap: 8px;
      padding: 0 8px;
    }
    .icon-btn {
      width: 40px; height: 40px;
      border: 0; background: transparent; color: var(--fg);
      display: flex; align-items: center; justify-content: center;
      border-radius: 999px;
    }
    .icon-btn.menu { width: 44px; height: 44px; }
    .icon-btn:active { background: rgba(255,255,255,.08); }
    .search-box {
      display: flex; align-items: center; gap: 8px;
      border-bottom: 1px solid var(--border);
      padding: 6px 0;
      min-width: 0;
    }
    .search-box svg { width: 20px; height: 20px; color: var(--muted); flex-shrink: 0; }
    .search-box span {
      font-size: 16px; color: var(--muted);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .top-actions { display: flex; align-items: center; }

    svg {
      fill: none; stroke: currentColor; stroke-width: 2;
      stroke-linecap: round; stroke-linejoin: round;
    }

    /* Orta alan: sadece Bağlantı yok */
    main {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 24px 20px calc(68px + env(safe-area-inset-bottom));
      gap: 14px;
    }
    .offline-text {
      font-size: 18px;
      font-weight: 700;
      color: var(--fg);
    }
    .retry {
      border: 0;
      border-radius: 999px;
      background: var(--primary);
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      padding: 10px 22px;
    }
    .retry:active { opacity: .86; }

    /* Gerçek alt menü */
    nav.bottom {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
      background: var(--bg);
      box-shadow: 0 -2px 12px rgba(0,0,0,.35);
      padding-bottom: env(safe-area-inset-bottom);
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      align-items: center;
    }
    .tab {
      height: 68px;
      border: 0; background: transparent;
      color: var(--muted);
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
      font-size: 11px; font-weight: 600; line-height: 1;
    }
    .tab svg { width: 24px; height: 24px; }
    .tab.active { color: var(--primary); }
    .plus-circle {
      width: 36px; height: 36px;
      border-radius: 999px;
      background: var(--primary);
      color: #fff;
      display: flex; align-items: center; justify-content: center;
    }
    .plus-circle svg { width: 24px; height: 24px; stroke-width: 3; }

    /* Sol yan panel */
    .overlay {
      position: fixed; inset: 0; z-index: 60;
      background: rgba(0,0,0,.55);
      opacity: 0; pointer-events: none;
      transition: opacity .2s ease;
    }
    .overlay.open { opacity: 1; pointer-events: auto; }
    aside.drawer {
      position: fixed; top: 0; bottom: 0; left: 0; z-index: 70;
      width: min(304px, 74vw);
      background: var(--bg);
      transform: translateX(-100%);
      transition: transform .22s ease;
      overflow-y: auto;
      padding: calc(16px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));
      display: flex; flex-direction: column; gap: 2px;
    }
    aside.drawer.open { transform: translateX(0); }
    .drawer-head {
      display: flex; align-items: center; gap: 10px;
      padding: 4px 4px 14px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 8px;
    }
    .drawer-head img { width: 32px; height: 32px; border-radius: 8px; }
    .drawer-head strong { font-size: 16px; }
    .drawer-item {
      height: 44px; width: 100%;
      border: 0; background: transparent; color: var(--fg);
      display: flex; align-items: center;
      padding: 0 4px;
      font-size: 15px; text-align: left;
      border-radius: 8px;
    }
    .drawer-item:active { background: rgba(255,255,255,.08); }
    .drawer-sep { border-top: 1px solid var(--border); margin: 10px 0; }
  </style>
</head>
<body>
  <header>
    <div class="topbar">
      <button class="icon-btn menu" type="button" aria-label="Yan paneli aç" onclick="toggleDrawer(true)">
        <svg viewBox="0 0 24 24" width="28" height="28" stroke-width="2.5"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>

      <div class="search-box" onclick="showOffline()">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <span>Arama</span>
      </div>

      <div class="top-actions">
        <button class="icon-btn" type="button" aria-label="Market" onclick="showOffline()">
          <svg viewBox="0 0 24 24" width="24" height="24"><path d="m2 7 2-4h16l2 4"/><path d="M4 7v13h16V7"/><path d="M2 7h20"/></svg>
        </button>
        <button class="icon-btn" type="button" aria-label="Bildirimler" onclick="showOffline()">
          <svg viewBox="0 0 24 24" width="24" height="24"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>
        </button>
        <button class="icon-btn" type="button" aria-label="Arkadaş bul" onclick="showOffline()">
          <svg viewBox="0 0 24 24" width="24" height="24"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5M15 20c0-2 1.6-3.8 4-4.2"/></svg>
        </button>
      </div>
    </div>
  </header>

  <main>
    <div id="msg" class="offline-text">Bağlantı yok</div>
    <button class="retry" type="button" onclick="retry()">Tekrar dene</button>
  </main>

  <nav class="bottom" aria-label="Alt menü">
    <button class="tab active" type="button" data-tab="akis">
      <svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>
      <span>Akış</span>
    </button>
    <button class="tab" type="button" data-tab="oyunlar">
      <svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M16 11h.01M18 13h.01"/></svg>
      <span>Oyunlar</span>
    </button>
    <button class="tab" type="button" aria-label="Oluştur" onclick="showOffline()">
      <span class="plus-circle">
        <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
      </span>
      <span>Oluştur</span>
    </button>
    <button class="tab" type="button" data-tab="topluluk">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/></svg>
      <span>Topluluk</span>
    </button>
    <button class="tab" type="button" data-tab="mesajlar">
      <svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/></svg>
      <span>Mesajlar</span>
    </button>
  </nav>

  <div id="overlay" class="overlay" onclick="toggleDrawer(false)"></div>
  <aside id="drawer" class="drawer" aria-label="Yan panel menüsü">
    <div class="drawer-head">
      <img src="icon.png" alt="MarkChat">
      <strong>MarkChat</strong>
    </div>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Canlı Odalar</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">İstatistiklerim</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Turnuvalar</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Etkinlikler</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Skor Tahtası</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Oyunlarım</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Topluluklar</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Arkadaşlarını Davet Et &amp; Ödül Kazan</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Kuponlarım</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Minecraft Dünyaları ve Modları</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Engellenenler</button>
    <div class="drawer-sep"></div>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Yüzen Baloncuk</button>
    <button class="drawer-item" type="button" onclick="pickDrawer()">Ayarlar</button>
  </aside>

  <script>
    var SITE = "__SITE_URL__";
    var tabs = document.querySelectorAll("nav.bottom .tab[data-tab]");
    tabs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        tabs.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        showOffline();
      });
    });

    function toggleDrawer(open) {
      document.getElementById("overlay").classList.toggle("open", open);
      document.getElementById("drawer").classList.toggle("open", open);
    }
    function pickDrawer() {
      toggleDrawer(false);
      showOffline();
    }
    function showOffline() {
      document.getElementById("msg").textContent = "Bağlantı yok";
    }
    function retry() {
      window.location.replace(SITE);
    }
    window.addEventListener("online", retry);
  </script>
</body>
</html>

HTML
sed -i "s|__SITE_URL__|$SITE_URL|g" www/offline.html
cat > capacitor.config.json <<JSON
{
  "appId": "$APP_ID",
  "appName": "MarkChat",
  "webDir": "www",
  "backgroundColor": "$COLOR",
  "appendUserAgent": "MarkChatApp",
  "server": { "url": "$SITE_URL", "androidScheme": "https" },
  "android": { "backgroundColor": "$COLOR", "adjustMarginsForEdgeToEdge": "auto" }
}
JSON

npm install --no-audit --no-fund @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
npx cap add android

RES="android/app/src/main/res"
MANIFEST="android/app/src/main/AndroidManifest.xml"

# Microphone and camera for voice chat and photo/video capture inside the app.
PERMS='    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />\n    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n    <uses-feature android:name="android.hardware.microphone" android:required="false" />'
sed -i "s|    <uses-permission android:name=\"android.permission.INTERNET\" />|&\n$PERMS|" "$MANIFEST"
sed -i 's|android:name=".MainActivity"|android:name=".MainActivity"\n            android:screenOrientation="portrait"|' "$MANIFEST"
grep -q RECORD_AUDIO "$MANIFEST" && grep -q screenOrientation "$MANIFEST"

# Native settings-page controls. No exported service, boot receiver or JS bridge.
mkdir -p android/app/src/main/java/live/markchat/app
cp "$REPO"/android-app/native/*.java android/app/src/main/java/live/markchat/app/
export SITE_URL
python3 - <<'PY'
import os
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse
url = os.environ['SITE_URL'].rstrip('/')
if urlparse(url).scheme != 'https' or not urlparse(url).netloc or '"' in url or '\\' in url:
    raise SystemExit('SITE_URL must be a safe https origin')
ns = 'http://schemas.android.com/apk/res/android'
ET.register_namespace('android', ns)
path = Path('android/app/src/main/AndroidManifest.xml')
tree = ET.parse(path)
root = tree.getroot()
for permission in ('SYSTEM_ALERT_WINDOW', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_SPECIAL_USE', 'FOREGROUND_SERVICE_MEDIA_PROJECTION', 'PACKAGE_USAGE_STATS', 'QUERY_ALL_PACKAGES'):
    ET.SubElement(root, 'uses-permission', {f'{{{ns}}}name': 'android.permission.' + permission})
ET.SubElement(root, 'uses-permission', {f'{{{ns}}}name': 'android.permission.WRITE_EXTERNAL_STORAGE', f'{{{ns}}}maxSdkVersion': '28'})
app = root.find('application')
service = ET.SubElement(app, 'service', {
    f'{{{ns}}}name': '.FloatingBubbleService', f'{{{ns}}}exported': 'false',
    f'{{{ns}}}foregroundServiceType': 'specialUse|mediaProjection'})
ET.SubElement(service, 'property', {f'{{{ns}}}name': 'android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE',
    f'{{{ns}}}value': 'User-started draggable overlay providing MarkChat chats and screen capture over games; stopped by the user from panel or notification'})
ET.SubElement(app, 'activity', {
    f'{{{ns}}}name': '.CapturePermissionActivity',
    f'{{{ns}}}exported': 'false',
    f'{{{ns}}}theme': '@android:style/Theme.Translucent.NoTitleBar',
    f'{{{ns}}}excludeFromRecents': 'true'})
ET.SubElement(app, 'activity', {
    f'{{{ns}}}name': '.BubbleFilePickerActivity',
    f'{{{ns}}}exported': 'false',
    f'{{{ns}}}theme': '@android:style/Theme.Translucent.NoTitleBar',
    f'{{{ns}}}excludeFromRecents': 'true'})
tree.write(path, encoding='utf-8', xml_declaration=True)
gradle = Path('android/app/build.gradle')
with gradle.open('a') as f:
    f.write('\nandroid { buildFeatures { buildConfig true }\n defaultConfig { buildConfigField "String", "MARKCHAT_SITE_URL", \'"' + url + '"\' } }\n')

PY

mkdir -p "$RES/drawable"
cat > "$RES/drawable/bubble_notification.xml" <<'XML'
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFF" android:pathData="M4,3L20,3Q22,3 22,5L22,16Q22,18 20,18L9,18L3,22L3,18Q2,18 2,16L2,5Q2,3 4,3Z"/>
</vector>
XML

# Pure native geometry tests are run before every APK build.
mkdir -p "$WORK/test-classes"
javac -d "$WORK/test-classes" "$REPO/android-app/native/OverlayPosition.java" "$REPO/android-app/test/OverlayPositionTest.java"
java -cp "$WORK/test-classes" live.markchat.app.OverlayPositionTest
javac -d "$WORK/test-classes" "$REPO/android-app/native/BubbleCommand.java" "$REPO/android-app/test/BubbleCommandTest.java"
java -cp "$WORK/test-classes" live.markchat.app.BubbleCommandTest

# App icon: the site's icon for old phones, and a padded, centred copy that newer
# phones may cut into a circle or rounded square without clipping the mark.
ICON_BG="#FF5833"
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  rm -f "$RES/mipmap-$d/ic_launcher_foreground.png"
  cp "$REPO/public/icon-192.png" "$RES/mipmap-$d/ic_launcher.png"
  cp "$REPO/public/icon-192.png" "$RES/mipmap-$d/ic_launcher_round.png"
done
rm -f "$RES/drawable-v24/ic_launcher_foreground.xml" "$RES/drawable/ic_launcher_background.xml"
cp "$REPO/android-app/icon-foreground.png" "$RES/mipmap-xxxhdpi/ic_launcher_foreground.png"
cat > "$RES/values/ic_launcher_background.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">$ICON_BG</color>
</resources>
XML
for n in ic_launcher ic_launcher_round; do
cat > "$RES/mipmap-anydpi-v26/$n.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
XML
done

# Opening screen and system bars in the app colour instead of the template splash.
find "$RES" -name "splash.png" -delete
cat > "$RES/values/styles.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="markchat">$COLOR</color>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">@color/markchat</item>
        <item name="colorPrimaryDark">@color/markchat</item>
        <item name="colorAccent">@color/markchat</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/markchat</item>
        <item name="android:statusBarColor">@color/markchat</item>
        <item name="android:navigationBarColor">@color/markchat</item>
        <item name="android:windowLightStatusBar">false</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/markchat</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
XML
mkdir -p "$RES/values-v35"
cat > "$RES/values-v35/styles.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/markchat</item>
        <item name="android:statusBarColor">@color/markchat</item>
        <item name="android:navigationBarColor">@color/markchat</item>
        <item name="android:windowLightStatusBar">false</item>
        <item name="android:windowOptOutEdgeToEdgeEnforcement">true</item>
    </style>
</resources>
XML

sed -i "s/versionCode 1\$/versionCode $VERSION_CODE/; s/versionName \"1.0\"/versionName \"1.$VERSION_CODE\"/" android/app/build.gradle

# Signing key: the saved one when provided (so new versions install over old ones), else a fresh one.
KEYSTORE="$WORK/markchat.keystore"
if [ -n "${ANDROID_KEYSTORE_BASE64:-}" ]; then
  echo "$ANDROID_KEYSTORE_BASE64" | base64 -d > "$KEYSTORE"
else
  keytool -genkeypair -keystore "$KEYSTORE" -alias markchat -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$STORE_PASS" -keypass "$STORE_PASS" -dname "CN=MarkChat, O=MarkChat, C=TR"
fi

cd android
chmod +x gradlew
./gradlew --no-daemon assembleRelease \
  -Pandroid.injected.signing.store.file="$KEYSTORE" \
  -Pandroid.injected.signing.store.password="$STORE_PASS" \
  -Pandroid.injected.signing.key.alias=markchat \
  -Pandroid.injected.signing.key.password="$STORE_PASS"

APK="$(find app/build/outputs/apk/release -name '*.apk' | head -n 1)"
test -n "$APK"
cp "$APK" "$OUT"
echo "APK hazir: $OUT ($(du -h "$OUT" | cut -f1))"
