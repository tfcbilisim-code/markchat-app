/** Marker the Android app adds to its browser identity (see android-app/build.sh). */
export const ANDROID_APP_MARK = "MarkChatApp";

export type DevicePlatform = "ios" | "android" | "pc";

/** The Android app is known by its identity marker, older wrappers by their referrer. */
export function isInstalledApp(displayMode: boolean, iosStandalone: boolean, referrer: string, userAgent = ""): boolean {
  return displayMode || iosStandalone || referrer.startsWith("android-app://") || userAgent.includes(ANDROID_APP_MARK);
}

/** Detects whether the visitor is on iOS (including iPadOS), Android, or PC. */
export function detectPlatform(userAgent: string, platform = "", maxTouchPoints = 0): DevicePlatform {
  if (/android/i.test(userAgent)) return "android";
  if (/iPhone|iPad|iPod/i.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1)) return "ios";
  return "pc";
}

/** Browser-safe helper that returns the current device platform. */
export function getDevicePlatform(): DevicePlatform {
  if (typeof navigator === "undefined") return "pc";
  return detectPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
}
