/** Marker the Android app adds to its browser identity (see android-app/build.sh). */
export const ANDROID_APP_MARK = "MarkChatApp";

/** The Android app is known by its identity marker, older wrappers by their referrer. */
export function isInstalledApp(displayMode: boolean, iosStandalone: boolean, referrer: string, userAgent = ""): boolean {
  return displayMode || iosStandalone || referrer.startsWith("android-app://") || userAgent.includes(ANDROID_APP_MARK);
}
