import { describe, expect, it } from "vitest";

import { FRAMES, priceLabel, SHOP_FRAMES } from "@/lib/frames";
import { GAMES, listedGames } from "@/lib/games";
import { formatDuration, pickRecordingMime, recordingFileName } from "@/lib/recorder";

describe("free frames", () => {
  it("offers exactly five free frames, listed first in the shop", () => {
    const free = FRAMES.filter((f) => f.price === 0);
    expect(free.map((f) => f.id)).toEqual([24, 25, 26, 27, 28]);
    expect(SHOP_FRAMES.slice(0, 5).every((f) => priceLabel(f) === "Ücretsiz")).toBe(true);
    expect(SHOP_FRAMES).toHaveLength(FRAMES.length);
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
  expect(GAMES).toHaveLength(13);
  expect(listedGames(["Fortnite", "Roblox", "Diğer"])).toEqual(["Roblox"]);
});
