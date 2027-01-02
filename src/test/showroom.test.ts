import { afterEach, describe, expect, it, vi } from "vitest";

import { finishShowroom, shouldShowShowroom } from "@/lib/showroom";

function mockDisplayMode(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches, media: query, addEventListener() {}, removeEventListener() {} }));
}

describe("showroom", () => {
  afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.unstubAllGlobals(); });

  it("shows in the browser until the visitor continues on the web", () => {
    mockDisplayMode(false);
    expect(shouldShowShowroom()).toBe(true);
    finishShowroom();
    expect(shouldShowShowroom()).toBe(false);
  });

  it("shows again in a new tab session", () => {
    mockDisplayMode(false);
    finishShowroom();
    sessionStorage.clear(); // tab closed and the site opened again
    expect(shouldShowShowroom()).toBe(true);
  });

  it("ignores the old permanent choice", () => {
    mockDisplayMode(false);
    localStorage.setItem("mc-showroom-done", "1");
    expect(shouldShowShowroom()).toBe(true);
  });

  it("never shows in the installed app", () => {
    mockDisplayMode(true);
    expect(shouldShowShowroom()).toBe(false);
  });
});
