import { describe, expect, it } from "vitest";
import { parseStreamLink, streamShareSchema, streamEmbedUrl, streamPublicUrl } from "@/lib/streaming";

describe("embedded broadcast links", () => {
  it("accepts public YouTube watch, live and short links", () => {
    for (const url of ["https://www.youtube.com/watch?v=abcdefghijk", "https://youtube.com/live/abcdefghijk?si=abc", "https://youtu.be/abcdefghijk"]) expect(parseStreamLink(url)).toEqual({ platform: "youtube", target: "abcdefghijk" });
  });
  it("accepts Twitch channel links and normalizes the channel", () => {
    expect(parseStreamLink("https://www.twitch.tv/MarkChat")).toEqual({ platform: "twitch", target: "markchat" });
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
