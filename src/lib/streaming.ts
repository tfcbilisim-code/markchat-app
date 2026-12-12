import { z } from "zod";

/** `pattern` is matched against the URL path; TikTok hands out a different ingest host per broadcast, so it is matched by domain suffix. */
export const STREAM_PLATFORMS = [
  { id: "youtube", label: "YouTube", hosts: ["a.rtmp.youtube.com"], suffixes: [], pattern: /^\/live2\/.+/, query: false, example: "rtmp://a.rtmp.youtube.com/live2/…" },
  { id: "twitch", label: "Twitch", hosts: ["live.twitch.tv"], suffixes: [], pattern: /^\/app\/.+/, query: false, example: "rtmp://live.twitch.tv/app/…" },
  { id: "facebook", label: "Facebook", hosts: ["live-api-s.facebook.com"], suffixes: [], pattern: /^\/rtmp\/.+/, query: false, example: "rtmps://live-api-s.facebook.com/rtmp/…" },
  { id: "tiktok", label: "TikTok", hosts: [], suffixes: [".tiktokcdn.com", ".tiktokcdn-us.com", ".tiktokcdn-eu.com", ".tiktokv.com"], pattern: /^\/[^/]+\/.+/, query: true, example: "rtmp://push-rtmp-….tiktokcdn.com/live/…" },
] as const satisfies readonly { id: string; label: string; hosts: readonly string[]; suffixes: readonly string[]; pattern: RegExp; query: boolean; example: string }[];

export type StreamPlatformId = (typeof STREAM_PLATFORMS)[number]["id"];

/** Which supported platform an address belongs to; null for anything else. Arbitrary outbound destinations are forbidden. */
export function streamPlatform(value: string): StreamPlatformId | null {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.hash) return null;
    if (!((url.protocol === "rtmps:" && (!url.port || url.port === "443")) || (url.protocol === "rtmp:" && (!url.port || url.port === "1935")))) return null;
    const host = url.hostname.toLowerCase();
    const found = STREAM_PLATFORMS.find((p) =>
      ((p.hosts as readonly string[]).includes(host) || (p.suffixes as readonly string[]).some((s) => host.endsWith(s) && host.length > s.length)) &&
      p.pattern.test(url.pathname) && (p.query || !url.search));
    return found?.id ?? null;
  } catch { return null; }
}
export function validStreamDestination(value: string): boolean { return streamPlatform(value) !== null; }

export const STREAM_TITLE_MAX = 80;
/** An external destination is required; its broadcast is also shown inside MarkChat. */
export const streamDestinationsSchema = z.object({
  destinations: z.array(z.string().max(2048).refine(validStreamDestination, "Geçerli bir YouTube, Twitch, Facebook veya TikTok yayın adresi gir.")).min(1, "En az bir platformun yayın adresini gir. Yalnızca MarkChat’te yayın açılamaz.").max(STREAM_PLATFORMS.length)
    .refine((urls) => new Set(urls.map(streamPlatform)).size === urls.length, "Her platform için yalnızca bir yayın adresi kullan."),
  title: z.string().trim().max(STREAM_TITLE_MAX).default(""),
});
export const watchStreamSchema = z.object({ userId: z.string().uuid() });

const ROOM_PREFIX = "mc-stream-";
export function streamRoom(userId: string): string { return `${ROOM_PREFIX}${userId}`; }
export function streamOwner(room: string): string | null { return room.startsWith(ROOM_PREFIX) && room.length > ROOM_PREFIX.length ? room.slice(ROOM_PREFIX.length) : null; }

/** Room metadata is written only by the server when a broadcast starts. */
export function parseLiveMeta(raw: string | null | undefined): { live: boolean; title: string } {
  try {
    const value: unknown = JSON.parse(raw || "{}");
    if (value && typeof value === "object" && (value as Record<string, unknown>)["live"] === true) {
      const title = (value as Record<string, unknown>)["title"];
      return { live: true, title: typeof title === "string" ? title.slice(0, STREAM_TITLE_MAX) : "" };
    }
  } catch { /* not live */ }
  return { live: false, title: "" };
}
