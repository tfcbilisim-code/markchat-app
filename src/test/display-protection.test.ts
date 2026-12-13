import { afterEach, describe, expect, it } from "vitest";
import { applyDisplay } from "@/lib/display";

afterEach(() => {
  document.querySelector('meta[name="color-scheme"]')?.remove();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.fontSize = "";
  window.localStorage.removeItem("markchat-display");
});

function addSchemeMeta() {
  const meta = document.createElement("meta");
  meta.name = "color-scheme";
  document.head.append(meta);
  return meta;
}

describe("display colour protection", () => {
  it("keeps the main theme dark without removing the selected text size", () => {
    const meta = addSchemeMeta();
    applyDisplay({ theme: "main", ui_scale: 125 });
    expect(meta.content).toBe("only dark");
    expect(document.documentElement.dataset["theme"]).toBe("main");
    expect(document.documentElement.style.fontSize).toBe("125%");
  });

  it("respects a manually selected white theme, then restores black protection", () => {
    const meta = addSchemeMeta();
    applyDisplay({ theme: "light", ui_scale: 100 });
    expect(meta.content).toBe("only light");
    expect(document.documentElement.dataset["theme"]).toBe("light");
    applyDisplay({ theme: "black", ui_scale: 100 });
    expect(meta.content).toBe("only dark");
    expect(document.documentElement.dataset["theme"]).toBe("black");
  });
});