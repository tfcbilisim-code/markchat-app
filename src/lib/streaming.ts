import { z } from "zod";

export type EmbeddedStream = { platform: "youtube" | "twitch"; target: string };
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL = /^[a-z0-9_]{1,25}$/;

/** Accept public links only; never persist RTMP keys or arbitrary iframe URLs. */
export function parseStreamLink(value: string): EmbeddedStream | null {
  const input = value.trim();
  if (!input) return null;
  try {
    const url = new URL(input.includes("://") ? input : `https://${input}`);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    const parts = url.pathname.split("/").filter(Boolean);
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
      const id = host === "youtu.be" ? parts[0] : parts[0] === "watch" ? url.searchParams.get("v") : ["live", "embed"].includes(parts[0] ?? "") ? parts[1] : null;
      return id && VIDEO_ID.test(id) ? { platform: "youtube", target: id } : null;
    }
    if (["twitch.tv", "www.twitch.tv", "m.twitch.tv"].includes(host) && parts.length === 1) {
      const target = parts[0]?.toLowerCase();
      return target && CHANNEL.test(target) && !["videos", "directory", "downloads", "settings"].includes(target) ? { platform: "twitch", target } : null;
    }
  } catch { /* Invalid public URL. */ }
  return null;
}

export const streamShareSchema = z.object({
  link: z.string().trim().max(2048).refine((v) => parseStreamLink(v) !== null, "YouTube yayın bağlantısı veya Twitch kanal bağlantısı gir."),
  title: z.string().trim().min(1, "Yayın başlığı gir.").max(80),
});

export function streamPublicUrl(stream: EmbeddedStream): string {
  return stream.platform === "youtube" ? `https://www.youtube.com/watch?v=${encodeURIComponent(stream.target)}` : `https://www.twitch.tv/${encodeURIComponent(stream.target)}`;
}
export function streamEmbedUrl(stream: EmbeddedStream, parents: string[]): string {
  if (stream.platform === "youtube") return `https://www.youtube.com/embed/${encodeURIComponent(stream.target)}?playsinline=1&autoplay=0`;
  const query = new URLSearchParams({ channel: stream.target, autoplay: "false" });
  for (const parent of new Set(parents)) query.append("parent", parent);
  return `https://player.twitch.tv/?${query}`;
}
