/** Guest browsing stays available; private inbox screens show the login prompt. */
export function needsGuestLogin(pathname: string): boolean {
  return pathname === "/bildirimler" || pathname === "/mesajlar" || pathname.startsWith("/mesajlar/");
}