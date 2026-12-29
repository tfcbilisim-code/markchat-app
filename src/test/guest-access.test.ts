import { beforeEach, describe, expect, it } from "vitest";
import { enterGuestMode, exitGuestMode, isGuestMode, needsGuestLogin } from "@/lib/guest-access";

describe("guest login prompt", () => {
  beforeEach(() => { exitGuestMode(); });

  it("requires login for notifications", () => { expect(needsGuestLogin("/bildirimler")).toBe(true); });
  it("requires login for every inbox tab", () => { expect(needsGuestLogin("/mesajlar")).toBe(true); });
  it("requires login for direct chats", () => { expect(needsGuestLogin("/mesajlar/player-id")).toBe(true); });
  it("requires login for own profile editing and empty profile paths", () => {
    expect(needsGuestLogin("/profil-duzenle")).toBe(true);
    expect(needsGuestLogin("/u/")).toBe(true);
  });
  it("keeps public browsing and language settings available", () => {
    for (const path of ["/akis", "/oyunlar", "/topluluk", "/u/player", "/ayarlar"]) expect(needsGuestLogin(path)).toBe(false);
  });
  it("tracks account-free guest browsing locally", () => {
    expect(isGuestMode()).toBe(false);
    enterGuestMode();
    expect(isGuestMode()).toBe(true);
    exitGuestMode();
    expect(isGuestMode()).toBe(false);
  });
});