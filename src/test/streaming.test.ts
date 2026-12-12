import { describe, expect, it } from "vitest";
import { parseStreamLink, streamShareSchema, streamEmbedUrl, streamPublicUrl } from "@/lib/streaming";

describe("embedded broadcast links", () => {
  it("accepts public YouTube watch, live and short links", () => {
    for (const url of ["https://www.youtube.com/watch?v=abcdefghijk", "https://youtube.com/live/abcdefghijk?si=abc", "https://youtu.be/abcdefghijk"]) expect(parseStreamLink(url)).toEqual({ platform: "youtube", target: "abcdefghijk" });
  });
  it("accepts Twitch channel links and normalizes the channel", () => {
    expect(parseStreamLink("https://www.twitch.tv/MarkChat")).toEqual({ platform: "twitch", target: "markchat" });
  });
  it("accepts Kick channels, not clips or recordings", () => {
    expect(parseStreamLink("https://kick.com/Mark-Chat")).toEqual({ platform: "kick", target: "mark-chat" });
    for (const url of ["https://kick.com/categories", "https://kick.com/markchat/videos/123", "https://kick.com/markchat/clips/123", "https://kick.com.evil.test/markchat"]) expect(parseStreamLink(url)).toBeNull();
  });
  it("accepts Facebook video links and rejects profiles or unresolved short links", () => {
    for (const url of ["https://www.facebook.com/markchat/videos/123456789/", "https://facebook.com/watch/?v=123456789", "https://m.facebook.com/video.php?v=123456789"]) expect(parseStreamLink(url)).toEqual({ platform: "facebook", target: "123456789" });
    for (const url of ["https://facebook.com/markchat", "https://fb.watch/abc", "https://facebook.com/watch/?v=abc", "https://facebook.com/share/v/abc"]) expect(parseStreamLink(url)).toBeNull();
  });
  it("accepts TikTok public LIVE channels without pretending posts are live", () => {
    expect(parseStreamLink("https://www.tiktok.com/@mark.chat/live")).toEqual({ platform: "tiktok", target: "mark.chat" });
    for (const url of ["https://tiktok.com/@markchat/video/123", "https://tiktok.com/@/live", "https://tiktok.com/@markchat/live/extra", "https://tiktok.com.evil.test/@markchat/live"]) expect(parseStreamLink(url)).toBeNull();
  });
  it("uses the official Kick player without autoplay", () => {
    expect(streamEmbedUrl({ platform: "kick", target: "markchat" }, [])).toBe("https://player.kick.com/markchat?autoplay=false");
  });
  it("embeds Facebook using only a canonical public video URL", () => {
    const url = new URL(streamEmbedUrl({ platform: "facebook", target: "123456789" }, []));
    expect(url.origin + url.pathname).toBe("https://www.facebook.com/plugins/video.php");
    expect(url.searchParams.get("href")).toBe("https://www.facebook.com/watch/?v=123456789");
    expect(url.searchParams.get("autoplay")).toBe("false");
  });
  it("opens TikTok LIVE externally and never constructs an unofficial iframe", () => {
    const stream = { platform: "tiktok", target: "mark.chat" } as const;
    expect(streamEmbedUrl(stream, [])).toBe("");
    expect(streamPublicUrl(stream)).toBe("https://www.tiktok.com/@mark.chat/live");
  });
  it("round-trips every supported platform through public links", () => {
    for (const stream of [{ platform: "youtube", target: "abcdefghijk" }, { platform: "twitch", target: "markchat" }, { platform: "kick", target: "mark-chat" }, { platform: "facebook", target: "123456789" }, { platform: "tiktok", target: "mark.chat" }] as const) {
      expect(parseStreamLink(streamPublicUrl(stream))).toEqual(stream);
      expect(streamShareSchema.safeParse({ title: "Oyun", link: streamPublicUrl(stream) }).success).toBe(true);
    }
  });
  it("rejects stream keys, arbitrary hosts, deceptive URLs and channel-only YouTube links", () => {
    for (const url of ["", "rtmp://live.twitch.tv/app/private", "https://youtube.com.evil.test/watch?v=abcdefghijk", "https://evil.test/live/abcdefghijk", "https://user@youtube.com/watch?v=abcdefghijk", "https://youtube.com:8080/watch?v=abcdefghijk", "https://youtube.com/@markchat", "https://twitch.tv/videos/123", "javascript:alert(1)", "https://youtube.com/watch?v=short"]) expect(parseStreamLink(url)).toBeNull();
  });
  it("requires a public link and a nonempty title", () => {
    expect(streamShareSchema.safeParse({ title: "", link: "https://twitch.tv/markchat" }).success).toBe(false);
    expect(streamShareSchema.safeParse({ title: "Oyun", link: "" }).success).toBe(false);
    expect(streamShareSchema.parse({ title: " Oyun ", link: "https://twitch.tv/markchat" }).title).toBe("Oyun");
  });
  it("constructs only the approved YouTube iframe and external link", () => {
    const stream = { platform: "youtube", target: "abcdefghijk" } as const;
    expect(streamEmbedUrl(stream, ["mark-chat.live"])).toBe("https://www.youtube.com/embed/abcdefghijk?playsinline=1&autoplay=0");
    expect(streamPublicUrl(stream)).toBe("https://www.youtube.com/watch?v=abcdefghijk");
  });
  it("supplies every Twitch parent once without autoplay", () => {
    const url = new URL(streamEmbedUrl({ platform: "twitch", target: "markchat" }, ["mark-chat.live", "www.mark-chat.live", "mark-chat.live"]));
    expect(url.hostname).toBe("player.twitch.tv");
    expect(url.searchParams.getAll("parent")).toEqual(["mark-chat.live", "www.mark-chat.live"]);
    expect(url.searchParams.get("autoplay")).toBe("false");
  });
});
