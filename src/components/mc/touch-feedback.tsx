import { useEffect } from "react";

/** One passive listener; no React renders or scans of the page on touch. */
export function TouchFeedback() {
  useEffect(() => {
    const clips = new Set<HTMLDivElement>();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    function onPointer(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || reduced.matches || !(event.target instanceof Element)) return;
      const control = event.target.closest<HTMLElement>('button, a[href], [role="tab"], [role="menuitem"], [role="option"], [role="combobox"]');
      if (!control || control.matches(':disabled, [aria-disabled="true"], [data-disabled]')) return;
      const rect = control.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
      const style = getComputedStyle(control);
      const clip = document.createElement("div");
      clip.className = "mc-ripple-clip";
      clip.setAttribute("aria-hidden", "true");
      clip.setAttribute("translate", "no");
      Object.assign(clip.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, borderRadius: style.borderRadius, color: style.color });
      const wave = document.createElement("span");
      wave.className = "mc-ripple-wave";
      Object.assign(wave.style, { left: `${x - radius}px`, top: `${y - radius}px`, width: `${radius * 2}px`, height: `${radius * 2}px` });
      clip.append(wave);
      clips.add(clip);
      document.body.append(clip);
      wave.addEventListener("animationend", () => { clip.remove(); clips.delete(clip); }, { once: true });
    }
    function clear() { for (const clip of clips) clip.remove(); clips.clear(); }
    document.addEventListener("pointerdown", onPointer, { passive: true, capture: true });
    document.addEventListener("pointercancel", clear, { passive: true });
    window.addEventListener("scroll", clear, { passive: true, capture: true });
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("pointercancel", clear);
      window.removeEventListener("scroll", clear, true);
      clear();
    };
  }, []);
  return null;
}