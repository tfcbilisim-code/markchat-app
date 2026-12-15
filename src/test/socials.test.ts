import { describe, expect, it } from "vitest";

import { cleanSocials, socialHandle, socialLinks } from "@/lib/socials";

describe("profile social links", () => {
  it("reads a name, an @name or the platform's own link", () => {
    expect(socialHandle("instagram", "@tfc.soft")).toBe("tfc.soft");
    expect(socialHandle("instagram", "https://www.instagram.com/tfc.soft/?hl=tr")).toBe("tfc.soft");
    expect(socialHandle("youtube", "youtube.com/@markchat")).toBe("markchat");
    expect(socialHandle("x", "https://twitter.com/markchat")).toBe("markchat");
  });

  it("refuses links to other sites and unsafe text", () => {
    expect(socialHandle("instagram", "https://evil.example/tfc")).toBeNull();
    expect(socialHandle("tiktok", "javascript:alert(1)")).toBeNull();
    expect(socialHandle("youtube", "https://www.youtube.com/channel/UC123")).toBeNull();
    expect(socialHandle("kick", "a b")).toBeNull();
  });

  it("builds links only from checked names and keeps Discord as a name", () => {
    expect(socialLinks({ tiktok: "markchat", discord: "mark_chat", instagram: "https://evil.example/x", other: "x" })).toEqual([
      { id: "tiktok", label: "TikTok", handle: "markchat", url: "https://www.tiktok.com/@markchat" },
      { id: "discord", label: "Discord", handle: "mark_chat", url: null },
    ]);
    expect(socialLinks(null)).toEqual([]);
  });

  it("names the account that could not be saved", () => {
    expect(cleanSocials({ instagram: " @tfc ", twitch: "" })).toEqual({ links: { instagram: "tfc" }, error: null });
    expect(cleanSocials({ kick: "https://kick.org/x" }).error).toContain("Kick");
  });
});
