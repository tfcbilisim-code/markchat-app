import { describe, expect, it } from "vitest";

import { canvasSize, editedFileName, moveTrim, outputSeconds } from "@/lib/video-edit";

describe("video editor", () => {
  it("keeps the cut inside the video and at least one second long", () => {
    expect(moveTrim({ start: 0, end: 10 }, "start", 4, 10)).toEqual({ start: 4, end: 10 });
    expect(moveTrim({ start: 0, end: 10 }, "start", 9.8, 10)).toEqual({ start: 9, end: 10 });
    expect(moveTrim({ start: 4, end: 10 }, "end", 2, 10)).toEqual({ start: 4, end: 5 });
    expect(moveTrim({ start: 4, end: 8 }, "end", 99, 10)).toEqual({ start: 4, end: 10 });
    expect(moveTrim({ start: 0, end: 0.5 }, "start", 0.4, 0.5)).toEqual({ start: 0, end: 0.5 });
  });
  it("shortens or lengthens the result with the speed", () => {
    expect(outputSeconds({ start: 2, end: 12 }, 2)).toBe(5);
    expect(outputSeconds({ start: 2, end: 12 }, 0.5)).toBe(20);
  });
  it("scales large frames down to even sizes and leaves small ones alone", () => {
    expect(canvasSize(1920, 1080)).toEqual({ width: 1280, height: 720 });
    expect(canvasSize(1080, 1920)).toEqual({ width: 720, height: 1280 });
    expect(canvasSize(641, 361)).toEqual({ width: 642, height: 362 });
  });
  it("names the edited file after the original", () => {
    expect(editedFileName("oyun.mov", "video/webm;codecs=vp9,opus")).toBe("oyun_duzenlendi.webm");
    expect(editedFileName("markchat-kayit.webm", "video/mp4;codecs=avc1")).toBe("markchat-kayit_duzenlendi.mp4");
  });
});
