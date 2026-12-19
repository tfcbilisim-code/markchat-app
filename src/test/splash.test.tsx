import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Splash } from "@/components/mc/splash";

describe("Opening video", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("opens with the supplied video and leaves when it ends", () => {
    render(<Splash />);
    const video = screen.getByLabelText("MarkChat giriş animasyonu");
    expect(video.getAttribute("src")).toContain("markchat-opening.mp4");
    fireEvent.ended(video);
    expect(screen.queryByTestId("splash")).not.toBeInTheDocument();
  });

  it("allows skipping the opening", () => {
    render(<Splash />);
    fireEvent.click(screen.getByRole("button", { name: "Animasyonu atla" }));
    expect(screen.queryByTestId("splash")).not.toBeInTheDocument();
  });

  it("does not block entry if the video fails", () => {
    render(<Splash />);
    fireEvent.error(screen.getByLabelText("MarkChat giriş animasyonu"));
    expect(screen.queryByTestId("splash")).not.toBeInTheDocument();
  });

  it("does not block entry if the video stalls", () => {
    render(<Splash />);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByTestId("splash")).not.toBeInTheDocument();
  });

  it("skips motion when the device requests reduced motion", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    render(<Splash />);
    expect(screen.queryByTestId("splash")).not.toBeInTheDocument();
  });
});