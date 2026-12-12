import { z } from "zod";

export type EmbeddedStream = { platform: "youtube" | "twitch" | "kick" | "facebook" | "tiktok"; target: string };
export const STREAM_PLATFORMS = { youtube: "YouTube", twitch: "Twitch", kick: "Kick", facebook: "Facebook", tiktok: "TikTok" } as const;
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
    if (["kick.com", "www.kick.com"].includes(host) && parts.length === 1) {
      const target = parts[0]?.toLowerCase();
      return target && /^[a-z0-9_-]{1,25}$/.test(target) && !["categories", "browse", "search", "settings", "dashboard", "clips", "videos", "login", "signup"].includes(target) ? { platform: "kick", target } : null;
    }
    if (["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com"].includes(host)) {
      const target = parts.length === 1 && ["watch", "video.php"].includes(parts[0] ?? "") ? url.searchParams.get("v") : parts.length === 3 && parts[1] === "videos" ? parts[2] : parts.length === 2 && parts[0] === "videos" ? parts[1] : null;
      return target && /^[0-9]{1,30}$/.test(target) ? { platform: "facebook", target } : null;
    }
    if (["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host) && (parts.length === 1 || (parts.length === 2 && parts[1] === "live"))) {
      const target = parts[0]?.startsWith("@") ? parts[0].slice(1) : null;
      return target && /^[A-Za-z0-9_][A-Za-z0-9_.]{0,23}$/.test(target) ? { platform: "tiktok", target } : null;
    }
  } catch { /* Invalid public URL. */ }
  return null;
}

export const streamShareSchema = z.object({
  link: z.string().trim().max(2048).refine((v) => parseStreamLink(v) !== null, "YouTube/Facebook yayın, Twitch/Kick kanal veya TikTok @kullanıcı/live bağlantısı gir."),
  title: z.string().trim().min(1, "Yayın başlığı gir.").max(80),
});

export function streamPublicUrl(stream: EmbeddedStream): string {
  const target = encodeURIComponent(stream.target);
  switch (stream.platform) {
    case "youtube": return `https://www.youtube.com/watch?v=${target}`;
    case "twitch": return `https://www.twitch.tv/${target}`;
    case "kick": return `https://kick.com/${target}`;
    case "facebook": return `https://www.facebook.com/watch/?v=${target}`;
    case "tiktok": return `https://www.tiktok.com/@${target}/live`;
  }
}
export function streamEmbedUrl(stream: EmbeddedStream, parents: string[]): string {
  // TikTok documents post embeds, not a supported LIVE player. Use the public link instead.
  if (stream.platform === "tiktok") return "";
  if (stream.platform === "kick") return `https://player.kick.com/${encodeURIComponent(stream.target)}?autoplay=false`;
  if (stream.platform === "facebook") return `https://www.facebook.com/plugins/video.php?${new URLSearchParams({ href: streamPublicUrl(stream), show_text: "false", autoplay: "false" })}`;
  if (stream.platform === "youtube") return `https://www.youtube.com/embed/${encodeURIComponent(stream.target)}?playsinline=1&autoplay=0`;
  const query = new URLSearchParams({ channel: stream.target, autoplay: "false" });
  for (const parent of new Set(parents)) query.append("parent", parent);
  return `https://player.twitch.tv/?${query}`;
}
