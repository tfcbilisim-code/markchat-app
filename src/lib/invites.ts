const KEY = "markchat-davet";

/** Invite link a member shares; the code is their username. */
export function inviteLink(origin: string, username: string): string {
  return `${origin}/auth?davet=${encodeURIComponent(username)}`;
}

/** Keeps the invite code across the sign-in redirect. */
export function rememberInvite(code: string): void {
  if (/^[a-z0-9_]{3,20}$/.test(code)) window.localStorage.setItem(KEY, code);
}

export function takeRememberedInvite(): string | null {
  const code = window.localStorage.getItem(KEY);
  if (code) window.localStorage.removeItem(KEY);
  return code;
}
