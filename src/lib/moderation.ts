/** Why the viewer may not moderate (ban, verify, delete) the target account, or null when allowed. The server and database enforce the same rules. */
export function moderationProblem(viewerIsAdmin: boolean, targetIsAdmin: boolean, isSelf: boolean): string | null {
  if (!viewerIsAdmin) return "Bu işlem için yetkin yok";
  if (isSelf) return "Bu işlemi kendi hesabına uygulayamazsın";
  if (targetIsAdmin) return "Yönetici hesaplarına işlem yapılamaz";
  return null;
}

/** Admins may delete anyone's post; everyone else only their own. */
export function canDeletePost(viewerIsAdmin: boolean, isAuthor: boolean): boolean {
  return viewerIsAdmin || isAuthor;
}
