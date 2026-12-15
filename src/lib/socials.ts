/** Social accounts a player may show on their profile. Links are always built from a checked handle, never from stored text. */
export const SOCIALS = [
  { id: "instagram", label: "Instagram", hosts: ["instagram.com"], placeholder: "kullaniciadi", url: (h: string) => `https://www.instagram.com/${h}` },
  { id: "tiktok", label: "TikTok", hosts: ["tiktok.com"], placeholder: "kullaniciadi", url: (h: string) => `https://www.tiktok.com/@${h}` },
  { id: "youtube", label: "YouTube", hosts: ["youtube.com"], placeholder: "kanaladi", url: (h: string) => `https://www.youtube.com/@${h}` },
  { id: "twitch", label: "Twitch", hosts: ["twitch.tv"], placeholder: "kanaladi", url: (h: string) => `https://www.twitch.tv/${h}` },
  { id: "kick", label: "Kick", hosts: ["kick.com"], placeholder: "kanaladi", url: (h: string) => `https://kick.com/${h}` },
  { id: "x", label: "X", hosts: ["x.com", "twitter.com"], placeholder: "kullaniciadi", url: (h: string) => `https://x.com/${h}` },
  // Discord has no profile page to open; the name is shown and copied.
  { id: "discord", label: "Discord", hosts: [] as string[], placeholder: "kullaniciadi", url: null },
] as const;
export type SocialId = (typeof SOCIALS)[number]["id"];
export type SocialLink = { id: SocialId; label: string; handle: string; url: string | null };

const HANDLE = /^[A-Za-z0-9._-]{2,40}$/;
const RESERVED = new Set(["channel", "c", "user", "watch", "share", "p", "reel", "explore"]);

/** The account name out of what the player typed: a bare name, an @name or the platform's own profile link. */
export function socialHandle(id: SocialId, raw: string): string | null {
  const social = SOCIALS.find((s) => s.id === id);
  let text = raw.trim();
  if (!social || !text) return null;
  if (/^https?:\/\//i.test(text) || text.includes("/")) {
    let link: URL;
    try { link = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
    const host = link.hostname.toLowerCase().replace(/^(www|m)\./, "");
    if (!social.hosts.some((h) => h === host)) return null;
    text = link.pathname.split("/").filter(Boolean)[0] ?? "";
    if (RESERVED.has(text.toLowerCase())) return null;
  }
  text = text.replace(/^@/, "");
  return HANDLE.test(text) ? text : null;
}

/** Checks the edit form; the error names the first account that could not be read. */
export function cleanSocials(input: Partial<Record<SocialId, string>>): { links: Partial<Record<SocialId, string>>; error: string | null } {
  const links: Partial<Record<SocialId, string>> = {};
  for (const social of SOCIALS) {
    const raw = input[social.id]?.trim() ?? "";
    if (!raw) continue;
    const handle = socialHandle(social.id, raw);
    if (!handle) return { links, error: `${social.label} hesabı okunamadı. Kullanıcı adını ya da ${social.label} profil bağlantını yaz.` };
    links[social.id] = handle;
  }
  return { links, error: null };
}

/** The saved accounts in display order; anything unreadable is left out. */
export function socialLinks(stored: unknown): SocialLink[] {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return [];
  const map = stored as Record<string, unknown>;
  return SOCIALS.flatMap((social) => {
    const value = map[social.id];
    const handle = typeof value === "string" ? socialHandle(social.id, value) : null;
    return handle ? [{ id: social.id, label: social.label, handle, url: social.url ? social.url(handle) : null }] : [];
  });
}
