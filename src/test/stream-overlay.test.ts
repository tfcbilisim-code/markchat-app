import { describe, expect, it } from "vitest";
import { DEFAULT_OVERLAY, overlayLayout, overlayLines } from "@/lib/stream-overlay";

const measure = (text: string) => text.length * 10;

describe("stream text overlay", () => {
  it("draws nothing for empty text", () => {
    expect(overlayLayout(1280, 720, { ...DEFAULT_OVERLAY, text: "   " }, measure)).toBeNull();
  });
  it("wraps to the width and keeps at most three lines", () => {
    expect(overlayLines("oyuna gelecek gelsin", measure, 130)).toEqual(["oyuna gelecek", "gelsin"]);
    const many = overlayLines("a ".repeat(40), measure, 30);
    expect(many).toHaveLength(3);
    expect(many[2]?.endsWith("…")).toBe(true);
  });
  it("breaks a single over-long word instead of overflowing", () => {
    for (const line of overlayLines("x".repeat(60), measure, 200)) expect(measure(line)).toBeLessThanOrEqual(200);
  });
  it("keeps the box inside the frame at every position and size", () => {
    for (const position of ["top", "middle", "bottom"] as const) for (const size of ["s", "m", "l"] as const) {
      const layout = overlayLayout(1280, 720, { ...DEFAULT_OVERLAY, text: "Oyuna gelecek gelsin ".repeat(4), position, size }, (t) => t.length * 40);
      expect(layout).not.toBeNull();
      const box = layout!.box;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w).toBeLessThanOrEqual(1280);
      expect(box.y + box.h).toBeLessThanOrEqual(720);
    }
  });
});
