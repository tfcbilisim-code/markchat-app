import { describe, expect, it } from "vitest";
import { clampCrop, cropOutputSize, cropScale, turnedSize } from "@/lib/crop";

const frame = { width: 320, height: 320 };
const wide = { width: 2000, height: 1000 };

describe("crop rules", () => {
  it("covers the frame at zoom 1 and swaps sides after a quarter turn", () => {
    expect(cropScale(wide, frame, { zoom: 1, turns: 0 })).toBeCloseTo(0.32);
    expect(turnedSize(wide, 1)).toEqual({ width: 1000, height: 2000 });
    expect(cropScale(wide, frame, { zoom: 1, turns: 1 })).toBeCloseTo(0.32);
  });
  it("never lets an empty edge into the frame", () => {
    expect(clampCrop(wide, frame, { zoom: 1, x: 999, y: 50, turns: 0 })).toEqual({ zoom: 1, x: 160, y: 0, turns: 0 });
    expect(clampCrop(wide, frame, { zoom: 2, x: -999, y: -999, turns: 0 })).toEqual({ zoom: 2, x: -480, y: -160, turns: 0 });
  });
  it("keeps zoom between 1 and 4 and turns between 0 and 3", () => {
    expect(clampCrop(wide, frame, { zoom: 9, x: 0, y: 0, turns: 5 })).toMatchObject({ zoom: 4, turns: 1 });
    expect(clampCrop(wide, frame, { zoom: 0.2, x: 0, y: 0, turns: -1 })).toMatchObject({ zoom: 1, turns: 3 });
  });
  it("saves in the frame's shape without upscaling past the source", () => {
    expect(cropOutputSize(wide, frame, { zoom: 1, x: 0, y: 0, turns: 0 }, 640)).toEqual({ width: 640, height: 640 });
    expect(cropOutputSize(wide, frame, { zoom: 4, x: 0, y: 0, turns: 0 }, 640)).toEqual({ width: 250, height: 250 });
    expect(cropOutputSize(wide, { width: 320, height: 240 }, { zoom: 1, x: 0, y: 0, turns: 0 }, 1280)).toEqual({ width: 1280, height: 960 });
  });
});
