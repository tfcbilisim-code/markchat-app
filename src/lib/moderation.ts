/** Why the viewer may not moderate (ban, verify, delete) the target account, or null when allowed. The server and database enforce the same rules. */
export function moderationProblem(viewerIsAdmin: boolean, targetIsAdmin: boolean, isSelf: boolean): string | null {
  if (!viewerIsAdmin) return "Bu işlem için yetkin yok";
  if (isSelf) return "Bu işlemi kendi hesabına uygulayamazsın";
  if (targetIsAdmin) return "Yönetici hesaplarına işlem yapılamaz";
  return null;
}

/** How long a temporary ban may last; the server accepts only these. */
export const BAN_DURATIONS = [
  { hours: 24, label: "1 gün" },
  { hours: 72, label: "3 gün" },
  { hours: 168, label: "7 gün" },
  { hours: 720, label: "30 gün" },
] as const;

export function isBanDuration(hours: number): boolean {
  return BAN_DURATIONS.some((d) => d.hours === hours);
}

/** What a ban row means right now: "temp" while a dated ban runs, "locked" for one with no end, null once a dated ban is over. */
export function banKind(ban: { until: string | null } | null | undefined, now: number): "temp" | "locked" | null {
  if (!ban) return null;
  if (ban.until === null) return "locked";
  return new Date(ban.until).getTime() > now ? "temp" : null;
}

/** Admins may delete anyone's post; everyone else only their own. */
export function canDeletePost(viewerIsAdmin: boolean, isAuthor: boolean): boolean {
  return viewerIsAdmin || isAuthor;
}
