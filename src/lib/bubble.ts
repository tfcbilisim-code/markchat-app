/** The floating message bubble: where it rests on this device and whether it is shown. */
export type BubblePlace = { side: "left" | "right"; y: number };
export const DEFAULT_PLACE: BubblePlace = { side: "right", y: 0.72 };

/** Keeps the bubble clear of the top bar and the bottom menu. */
const TOP = 0.12;
const BOTTOM = 0.8;

/** Where a dragged bubble comes to rest: it sticks to the nearer side edge. */
export function snapBubble(x: number, y: number, width: number, height: number): BubblePlace {
  const ratio = height > 0 ? y / height : DEFAULT_PLACE.y;
  return { side: x < width / 2 ? "left" : "right", y: Math.min(BOTTOM, Math.max(TOP, ratio)) };
}

export function normalizePlace(raw: unknown): BubblePlace {
  if (typeof raw !== "object" || raw === null) return DEFAULT_PLACE;
  const { side, y } = raw as { side?: unknown; y?: unknown };
  if ((side !== "left" && side !== "right") || typeof y !== "number" || !Number.isFinite(y)) return DEFAULT_PLACE;
  return { side, y: Math.min(BOTTOM, Math.max(TOP, y)) };
}

const PLACE_KEY = "markchat-bubble-place";
const OFF_KEY = "markchat-bubble-off";
const listeners = new Set<() => void>();

export function readPlace(): BubblePlace {
  try {
    return normalizePlace(JSON.parse(window.localStorage.getItem(PLACE_KEY) ?? "null"));
  } catch {
    return DEFAULT_PLACE;
  }
}

export function savePlace(place: BubblePlace): void {
  try {
    window.localStorage.setItem(PLACE_KEY, JSON.stringify(place));
  } catch {
    // Private mode: the bubble still moves for this visit.
  }
}

export function bubbleEnabled(): boolean {
  try {
    return window.localStorage.getItem(OFF_KEY) !== "1";
  } catch {
    return true;
  }
}

export function setBubbleEnabled(on: boolean): void {
  try {
    if (on) window.localStorage.removeItem(OFF_KEY);
    else window.localStorage.setItem(OFF_KEY, "1");
  } catch {
    // Private mode: nothing to remember.
  }
  listeners.forEach((notify) => notify());
}

export function subscribeBubble(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}
