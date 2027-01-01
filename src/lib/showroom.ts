import { isInstalledApp } from "@/lib/app-install";

const SHOWROOM_KEY = "mc-showroom-done";

/** Browser visitors see the showroom until they choose to continue on the web; installed apps never do. */
export function shouldShowShowroom(): boolean {
  if (typeof window === "undefined") return false;
  const mode = window.matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)");
  if (isInstalledApp(mode.matches, Reflect.get(navigator, "standalone") === true, document.referrer, navigator.userAgent)) return false;
  try { return window.localStorage.getItem(SHOWROOM_KEY) !== "1"; }
  catch { return true; }
}

/** Remembers that this browser chose to continue on the web. */
export function finishShowroom(): void {
  try { window.localStorage.setItem(SHOWROOM_KEY, "1"); }
  catch { /* ignore storage restrictions */ }
}
