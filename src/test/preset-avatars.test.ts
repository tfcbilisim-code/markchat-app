import { describe, expect, it } from "vitest";

import { PRESET_AVATAR_GROUPS, presetAvatarPaths } from "@/lib/preset-avatars";

describe("ready-made profile photos", () => {
  it("offers every reviewed photo exactly once", () => {
    const all = PRESET_AVATAR_GROUPS.flatMap((g) => presetAvatarPaths(g.id));
    expect(all).toHaveLength(621);
    expect(new Set(all).size).toBe(621);
  });
  it("leaves out the photos removed after review", () => {
    expect(presetAvatarPaths("sanat")).not.toContain("presets/avatars/s20_02.jpg");
    expect(presetAvatarPaths("anime")[0]).toBe("presets/avatars/s01_01.jpg");
  });
});
