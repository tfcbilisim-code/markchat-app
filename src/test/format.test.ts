import { describe, expect, it } from "vitest";

import { isValidUsername, normalizeUsername, timeAgo } from "@/lib/format";

describe("usernames", () => {
  it("normalizes Turkish letters, spaces and symbols", () => {
    expect(normalizeUsername("Çılgın Oyuncu!")).toBe("cilgin_oyuncu");
  });

  it("accepts only 3-20 lowercase letters, digits and underscores", () => {
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("pro_gamer_42")).toBe(true);
    expect(isValidUsername("Büyük")).toBe(false);
    expect(isValidUsername("a".repeat(21))).toBe(false);
  });
});

describe("timeAgo", () => {
  it("shows minutes and hours in Turkish short form", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    expect(timeAgo("2026-01-01T11:59:40Z", now)).toBe("şimdi");
    expect(timeAgo("2026-01-01T11:15:00Z", now)).toBe("45 dk");
    expect(timeAgo("2026-01-01T09:00:00Z", now)).toBe("3 sa");
  });
});
