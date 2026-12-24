# android-app

- The Android app is a Capacitor shell generated at build time by `android-app/build.sh` (run by `.github/workflows/build-apk.yml`); it loads the live site and adds no dependency to `package.json`; the site recognises it by the `MarkChatApp` user-agent mark (`src/lib/app-install.ts`). Why: SSR and server functions cannot be bundled into an APK, and site updates must reach the app without a new build.

- Native overlay sources live in `native/` and are copied into the generated Android project; only user-gesture main-frame navigation from `/yuzen-baloncuk` at the configured HTTPS origin opens native confirmation/permission controls. Panel WebViews use the same HTTPS origin without a JavaScript credential bridge. Why: one APK and explicit user control without a floating in-app button.
