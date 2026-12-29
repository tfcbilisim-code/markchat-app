const GUEST_MODE_KEY = "mc-guest-mode";

/** Reads whether the visitor entered without an account on this device. */
export function isGuestMode(): boolean {
  if (typeof window === "undefined") return false;
  try { return window.localStorage.getItem(GUEST_MODE_KEY) === "1"; }
  catch { return false; }
}

/** Enters account-free guest browsing locally without creating any account. */
export function enterGuestMode(): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(GUEST_MODE_KEY, "1"); }
  catch { /* ignore storage restrictions */ }
}

/** Leaves local guest browsing when signing in or returning to the login screen. */
export function exitGuestMode(): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(GUEST_MODE_KEY); }
  catch { /* ignore storage restrictions */ }
}

/** Guest browsing stays available; private inbox and own-profile screens require an account. */
export function needsGuestLogin(pathname: string): boolean {
  return (
    pathname === "/bildirimler"
    || pathname === "/mesajlar"
    || pathname.startsWith("/mesajlar/")
    || pathname === "/profil-duzenle"
    || pathname.startsWith("/profil-duzenle/")
    || pathname === "/u"
    || pathname === "/u/"
  );
}