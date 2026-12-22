import { describe, expect, it } from "vitest";

import { isInstalledApp } from "@/lib/app-install";

describe("APK download visibility", () => {
  it("keeps the download available to website visitors", () => {
    expect(isInstalledApp(false, false, "https://mark-chat.live/")).toBe(false);
  });
  it("hides it in standalone app windows", () => {
    expect(isInstalledApp(true, false, "")).toBe(true);
  });
  it("hides it in an Android app wrapper", () => {
    expect(isInstalledApp(false, false, "android-app://live.markchat.app/")).toBe(true);
  });
  it("hides it inside the MarkChat Android app", () => {
    expect(isInstalledApp(false, false, "", "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile MarkChatApp")).toBe(true);
  });
  it("keeps it for an ordinary Android browser", () => {
    expect(isInstalledApp(false, false, "", "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile")).toBe(false);
  });
  it("hides it in an iOS home-screen app", () => {
    expect(isInstalledApp(false, true, "")).toBe(true);
  });
});