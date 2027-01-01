import { afterEach, describe, expect, it, vi } from "vitest";

import { finishShowroom, shouldShowShowroom } from "@/lib/showroom";

function mockDisplayMode(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches, media: query, addEventListener() {}, removeEventListener() {} }));
}

describe("showroom", () => {
  afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });

  it("shows in the browser until the visitor continues on the web", () => {
    mockDisplayMode(false);
    expect(shouldShowShowroom()).toBe(true);
    finishShowroom();
    expect(shouldShowShowroom()).toBe(false);
  });

  it("never shows in the installed app", () => {
    mockDisplayMode(true);
    expect(shouldShowShowroom()).toBe(false);
  });
});
