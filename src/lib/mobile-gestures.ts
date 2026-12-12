/** Deliberate gestures only; diagonal scrolling must never change tabs. */
export function swipeStep(dx: number, dy: number) {
  return Math.abs(dx) >= 70 && Math.abs(dx) > Math.abs(dy) * 1.8 ? (dx < 0 ? 1 : -1) : 0;
}

export function pullDistance(dx: number, dy: number) {
  return dy > 0 && dy > Math.abs(dx) * 1.8 ? Math.min(96, dy * 0.45) : 0;
}

export function hapticTap() {
  if (typeof navigator === "undefined" || typeof window === "undefined") return;
  if (!window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { navigator.vibrate?.(10); } catch { /* Unsupported devices stay silent. */ }
}