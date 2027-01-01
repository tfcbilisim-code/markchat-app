import { describe, expect, it } from "vitest";

import { canAfford, FRAMES } from "@/lib/frames";
import { levelFromXp, levelProgress, xpForLevel } from "@/lib/levels";

describe("levels", () => {
  it("starts at level 1 and each level costs 50 XP more than the last", () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(49)).toBe(1);
    expect(levelFromXp(50)).toBe(2);
    expect(levelFromXp(149)).toBe(2);
    expect(levelFromXp(150)).toBe(3);
    expect(xpForLevel(10)).toBe(2250);
  });

  it("reports progress inside the current level", () => {
    expect(levelProgress(75)).toEqual({ level: 2, into: 25, span: 100, percent: 25 });
  });
});

describe("frame shop", () => {
  it("lets a player buy a frame only with enough jetons", () => {
    const titan = FRAMES[14];
    if (!titan) throw new Error("Frame 15 is missing");
    expect(titan.price).toBe(1000);
    expect(canAfford(titan, 999)).toBe(false);
    expect(canAfford(titan, 1000)).toBe(true);
  });

  it("matches the price list the database charges", () => {
    expect(FRAMES.map((f) => f.price)).toEqual([
      50, 50, 100, 100, 150, 150, 200, 250, 300, 350, 400, 500, 600, 800, 1000,
      1000, 1000, 1000, 1000, 1000, 300, 300, 300, 0, 0, 0, 0, 0, 300, 300, 300, 300, 300, 300,
    ]);
  });
});
