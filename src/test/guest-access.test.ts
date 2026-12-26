import { describe, expect, it } from "vitest";
import { needsGuestLogin } from "@/lib/guest-access";

describe("guest login prompt", () => {
  it("requires login for notifications", () => { expect(needsGuestLogin("/bildirimler")).toBe(true); });
  it("requires login for every inbox tab", () => { expect(needsGuestLogin("/mesajlar")).toBe(true); });
  it("requires login for direct chats", () => { expect(needsGuestLogin("/mesajlar/player-id")).toBe(true); });
  it("keeps public browsing and language settings available", () => {
    for (const path of ["/akis", "/oyunlar", "/topluluk", "/u/player", "/ayarlar"]) expect(needsGuestLogin(path)).toBe(false);
  });
});