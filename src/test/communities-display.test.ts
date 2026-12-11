import { describe, expect, it } from "vitest";

import { canWriteChannel, communityPerms } from "@/lib/communities";
import { DEFAULT_DISPLAY, normalizeDisplay } from "@/lib/display";
import { frameById } from "@/lib/frames";

const none = { manage_community: false, manage_channels: false, manage_stickers: false, manage_messages: false };

describe("community permissions", () => {
  it("gives the owner every permission without any role", () => {
    expect(communityPerms(true, [])).toEqual({ community: true, channels: true, stickers: true, messages: true });
  });
  it("gives a member only what their roles allow", () => {
    expect(communityPerms(false, [none, { ...none, manage_stickers: true }])).toEqual({ community: false, channels: false, stickers: true, messages: false });
    expect(communityPerms(false, [])).toEqual({ community: false, channels: false, stickers: false, messages: false });
  });
});

describe("locked channels", () => {
  it("lets every member write in an open channel", () => {
    expect(canWriteChannel({ locked: false, write_role_ids: [] }, false, [])).toBe(true);
  });
  it("blocks members without an allowed role in a locked channel", () => {
    expect(canWriteChannel({ locked: true, write_role_ids: ["a"] }, false, ["b"])).toBe(false);
    expect(canWriteChannel({ locked: true, write_role_ids: [] }, false, [])).toBe(false);
  });
  it("lets allowed roles and channel managers write in a locked channel", () => {
    expect(canWriteChannel({ locked: true, write_role_ids: ["a"] }, false, ["b", "a"])).toBe(true);
    expect(canWriteChannel({ locked: true, write_role_ids: [] }, true, [])).toBe(true);
  });
});

describe("display settings", () => {
  it("keeps the three themes and known screen sizes, falling back to the defaults otherwise", () => {
    expect(normalizeDisplay({ theme: "light", ui_scale: 125 })).toEqual({ theme: "light", ui_scale: 125 });
    expect(normalizeDisplay({ theme: "black", ui_scale: 90 })).toEqual({ theme: "black", ui_scale: 90 });
    expect(normalizeDisplay({ theme: "pink", ui_scale: 300 })).toEqual(DEFAULT_DISPLAY);
    expect(normalizeDisplay(null)).toEqual(DEFAULT_DISPLAY);
  });
});

describe("Minecraft frames", () => {
  it("cost 300 jetons each", () => {
    expect([21, 22, 23].map((id) => frameById(id)?.price)).toEqual([300, 300, 300]);
  });
});
