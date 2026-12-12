import { z } from "zod";

export const STREAM_PLATFORMS = [
  { id: "youtube", label: "YouTube", host: "a.rtmp.youtube.com", path: "/live2/" },
  { id: "twitch", label: "Twitch", host: "live.twitch.tv", path: "/app/" },
  { id: "facebook", label: "Facebook", host: "live-api-s.facebook.com", path: "/rtmp/" },
] as const;

/** Only the three selected providers may receive video; arbitrary outbound destinations are forbidden. */
export function validStreamDestination(value: string): boolean {
  try {
    const url = new URL(value);
    return !url.username && !url.password && !url.search && !url.hash &&
      STREAM_PLATFORMS.some((p) => url.hostname === p.host && url.pathname.startsWith(p.path) && url.pathname.length > p.path.length) &&
      ((url.protocol === "rtmps:" && (!url.port || url.port === "443")) || (url.protocol === "rtmp:" && (!url.port || url.port === "1935")));
  } catch { return false; }
}

export const streamDestinationsSchema = z.object({
  destinations: z.array(z.string().max(2048).refine(validStreamDestination, "Geçerli bir YouTube, Twitch veya Facebook yayın adresi gir.")).min(1).max(3)
    .refine((urls) => new Set(urls.map((value) => new URL(value).hostname)).size === urls.length, "Her platform için yalnızca bir yayın adresi kullan."),
});
export function streamRoom(userId: string): string { return `mc-stream-${userId}`; }
