import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Splash, SPLASH_FADE_AT, SPLASH_GONE_AT } from "@/components/mc/splash";

describe("Opening picture", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });
  it("shows the supplied picture without a skip button or video", () => {
    render(<Splash />);
    expect(screen.getByRole("img", { name: "MarkChat açılış ekranı" }).getAttribute("src")).toContain("markchat-opening.png");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByTestId("splash").querySelector("video")).toBeNull();
  });
  it("automatically allows entry without extending startup", () => {
    render(<Splash />);
    act(() => vi.advanceTimersByTime(SPLASH_GONE_AT - 1));
    expect(screen.getByTestId("splash")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId("splash")).not.toBeInTheDocument();
  });
  it("fades out smoothly before it disappears", () => {
    render(<Splash />);
    expect(screen.getByTestId("splash")).toHaveAttribute("data-phase", "shown");
    act(() => vi.advanceTimersByTime(SPLASH_FADE_AT));
    expect(screen.getByTestId("splash")).toHaveAttribute("data-phase", "fading");
    expect(screen.getByTestId("splash").className).toContain("opacity-0");
  });
  it("allows entry when the picture cannot load", () => {
    render(<Splash />);
    fireEvent.error(screen.getByRole("img", { name: "MarkChat açılış ekranı" }));
    expect(screen.queryByTestId("splash")).not.toBeInTheDocument();
  });
});
