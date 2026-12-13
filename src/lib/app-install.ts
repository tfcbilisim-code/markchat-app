/** TWA wrappers identify their Android origin through the referrer. */
export function isInstalledApp(displayMode: boolean, iosStandalone: boolean, referrer: string): boolean {
  return displayMode || iosStandalone || referrer.startsWith("android-app://");
}