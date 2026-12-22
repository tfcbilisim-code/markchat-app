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
COLOR="#232532"
VERSION_CODE="${VERSION_CODE:-1}"
STORE_PASS="${ANDROID_KEYSTORE_PASSWORD:-markchat-local}"

rm -rf "$WORK" && mkdir -p "$WORK/www" && cd "$WORK"

cat > package.json <<JSON
{ "name": "markchat-android", "private": true, "version": "1.0.0" }
JSON
cat > www/index.html <<HTML
<!doctype html><meta charset="utf-8"><title>MarkChat</title><body style="background:$COLOR"></body>
HTML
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
