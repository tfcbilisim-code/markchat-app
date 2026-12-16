import { describe, expect, it } from "vitest";

import { roomClock } from "@/lib/game-rooms";
import { reactionSummary } from "@/lib/reactions";

describe("message reactions", () => {
  it("counts each emoji once per message and marks my own", () => {
    const rows = [
      { emoji: "🔥", user_id: "a" },
      { emoji: "👍", user_id: "me" },
      { emoji: "🔥", user_id: "me" },
    ];
    expect(reactionSummary(rows, "me")).toEqual([
      { emoji: "👍", count: 1, mine: true },
      { emoji: "🔥", count: 2, mine: true },
    ]);
    expect(reactionSummary(rows, "b")).toEqual([
      { emoji: "👍", count: 1, mine: false },
      { emoji: "🔥", count: 2, mine: false },
    ]);
  });
  it("ignores emoji outside the list and shows nothing without reactions", () => {
    expect(reactionSummary([{ emoji: "💩", user_id: "a" }], "a")).toEqual([]);
    expect(reactionSummary([], "a")).toEqual([]);
  });
});

describe("room clock", () => {
  const start = "2026-12-16T10:00:00.000Z";
  const at = (ms: number) => new Date(start).getTime() + ms;
  it("shows the time a room has been open as 00:00,00", () => {
    expect(roomClock(start, at(0))).toBe("00:00,00");
    expect(roomClock(start, at(65_000))).toBe("00:01,05");
    expect(roomClock(start, at(3 * 3_600_000 + 7 * 60_000 + 9_000))).toBe("03:07,09");
  });
  it("never runs backwards", () => {
    expect(roomClock(start, at(-5_000))).toBe("00:00,00");
  });
});
