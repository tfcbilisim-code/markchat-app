import { describe, expect, it } from "vitest";
import { pullDistance, swipeStep } from "@/lib/mobile-gestures";

describe("phone feed gestures", () => {
  it("changes tabs only on a deliberate horizontal swipe", () => {
    expect(swipeStep(-90, 10)).toBe(1);
    expect(swipeStep(90, 10)).toBe(-1);
    expect(swipeStep(40, 0)).toBe(0);
    expect(swipeStep(90, 100)).toBe(0);
  });
  it("requires a downward pull and caps the indicator height", () => {
    expect(pullDistance(0, 160)).toBe(72);
    expect(pullDistance(0, 500)).toBe(96);
    expect(pullDistance(0, -160)).toBe(0);
    expect(pullDistance(180, 160)).toBe(0);
  });
});