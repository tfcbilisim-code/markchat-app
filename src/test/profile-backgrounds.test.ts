import { describe, expect, it } from "vitest";
import { PROFILE_BACKGROUNDS, profileBackgroundUrl } from "@/lib/profile-backgrounds";

describe("curated profile backgrounds", () => {
  it("resolves each selected scene independently", () => {
    const cover = PROFILE_BACKGROUNDS[0];
    const about = PROFILE_BACKGROUNDS[1];
    expect(profileBackgroundUrl(cover.ref)).toBe(cover.url);
    expect(profileBackgroundUrl(about.ref)).toBe(about.url);
    expect(profileBackgroundUrl(cover.ref)).not.toBe(profileBackgroundUrl(about.ref));
  });
  it("does not resolve uploads or unknown presets as curated artwork", () => {
    expect(profileBackgroundUrl("someone/photo.jpg")).toBeNull();
    expect(profileBackgroundUrl("preset:scene-unknown")).toBeNull();
    expect(profileBackgroundUrl(null)).toBeNull();
  });
});