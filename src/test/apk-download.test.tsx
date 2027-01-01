import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApkDownload } from "@/components/mc/apk-download";
import { getDevicePlatform } from "@/lib/app-install";

vi.mock("@/lib/app-install", async (original) => ({
  ...await original<typeof import("@/lib/app-install")>(),
  getDevicePlatform: vi.fn(),
}));
vi.mock("@/components/mc/logo", () => ({ LogoMark: () => null }));
vi.mock("@/components/mc/sidebar-icon", () => ({ SidebarIcon: () => null }));

describe("Platform-specific install card", () => {
  beforeEach(() => {
    vi.mocked(getDevicePlatform).mockReturnValue("ios");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => null }));
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it("opens and closes instructions on iOS without requesting an APK", () => {
    render(<ApkDownload />);
    fireEvent.click(screen.getByRole("button", { name: "iOS için kur" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Anladım" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // Reading instructions must not pretend the app has been installed.
    expect(screen.getByRole("button", { name: "iOS için kur" })).toBeInTheDocument();
  });

  it("hides the entire card in iOS home-screen mode", () => {
    vi.stubGlobal("navigator", { standalone: true, userAgent: navigator.userAgent });
    const { container } = render(<ApkDownload />);
    expect(container).toBeEmptyDOMElement();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("hides the card in installed display mode", () => {
    const media = window.matchMedia("");
    vi.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true });
    const { container } = render(<ApkDownload />);
    expect(container).toBeEmptyDOMElement();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(["android", "pc"] as const)("preserves the APK download for %s web", (platform) => {
    vi.mocked(getDevicePlatform).mockReturnValue(platform);
    render(<ApkDownload />);
    expect(screen.getByRole("link", { name: "İndir" })).toHaveAttribute("href", "/downloads/Markchat.apk");
    expect(screen.queryByRole("button", { name: "iOS için kur" })).not.toBeInTheDocument();
  });
});