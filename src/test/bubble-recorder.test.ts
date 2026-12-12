import { describe, expect, it } from "vitest";

import { normalizePlace, snapBubble } from "@/lib/bubble";
import { FRAMES, priceLabel, SHOP_FRAMES } from "@/lib/frames";
import { GAMES } from "@/lib/games";
import { formatDuration, pickRecordingMime, recordingFileName } from "@/lib/recorder";

describe("free frames", () => {
  it("offers exactly five free frames, listed first in the shop", () => {
    const free = FRAMES.filter((f) => f.price === 0);
    expect(free.map((f) => f.id)).toEqual([24, 25, 26, 27, 28]);
    expect(SHOP_FRAMES.slice(0, 5).every((f) => priceLabel(f) === "Ücretsiz")).toBe(true);
    expect(SHOP_FRAMES).toHaveLength(FRAMES.length);
  });
});

describe("message bubble", () => {
  it("sticks to the nearer side edge after a drag", () => {
    expect(snapBubble(100, 400, 400, 800)).toEqual({ side: "left", y: 0.5 });
    expect(snapBubble(300, 400, 400, 800).side).toBe("right");
  });
  it("stays clear of the top and bottom bars", () => {
    expect(snapBubble(0, 0, 400, 800).y).toBe(0.12);
    expect(snapBubble(0, 800, 400, 800).y).toBe(0.8);
    expect(normalizePlace({ side: "up", y: 2 })).toEqual({ side: "right", y: 0.72 });
  });
});

describe("screen recording", () => {
  it("picks the first format the browser can write", () => {
    expect(pickRecordingMime((m) => m.startsWith("video/webm"))).toBe("video/webm;codecs=vp9,opus");
    expect(pickRecordingMime(() => false)).toBeNull();
  });
  it("names the file by start time and shows elapsed time", () => {
    expect(recordingFileName(new Date(2026, 11, 12, 9, 5), "video/webm")).toBe("markchat-kayit_2026-12-12_09-05.webm");
    expect(formatDuration(75)).toBe("01:15");
    expect(formatDuration(3723)).toBe("1:02:03");
  });
});

it("keeps the game list unique with 'Diğer' last", () => {
  expect(new Set(GAMES).size).toBe(GAMES.length);
  expect(GAMES.length).toBeGreaterThan(60);
  expect(GAMES.at(-1)).toBe("Diğer");
});
