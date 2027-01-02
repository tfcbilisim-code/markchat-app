import { isInstalledApp } from "@/lib/app-install";

const SHOWROOM_KEY = "mc-showroom-done";

/**
 * Browser visitors see the showroom until they choose to continue on the web; installed apps never do.
 * The choice lives in sessionStorage, so it lasts only for this tab: closing the tab and opening the site again shows the showroom again.
 */
export function shouldShowShowroom(): boolean {
  if (typeof window === "undefined") return false;
  const mode = window.matchMedia("(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)");
  if (isInstalledApp(mode.matches, Reflect.get(navigator, "standalone") === true, document.referrer, navigator.userAgent)) return false;
  try {
    window.localStorage.removeItem(SHOWROOM_KEY); // drop the old permanent choice
    return window.sessionStorage.getItem(SHOWROOM_KEY) !== "1";
  }
  catch { return true; }
}

/** Remembers, for this tab only, that the visitor chose to continue on the web. */
export function finishShowroom(): void {
  try { window.sessionStorage.setItem(SHOWROOM_KEY, "1"); }
  catch { /* ignore storage restrictions */ }
}
