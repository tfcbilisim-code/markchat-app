import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { hapticTap, pullDistance, swipeStep } from "@/lib/mobile-gestures";

export function MobileFeedGestures({ children, onSwipe, onRefresh }: {
  children: ReactNode;
  onSwipe: (step: number) => void;
  onRefresh: () => Promise<void>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onSwipe, onRefresh });
  const busy = useRef(false);
  const [pull, setPull] = useState(0);
  const [status, setStatus] = useState("");

  useEffect(() => { callbacks.current = { onSwipe, onRefresh }; }, [onSwipe, onRefresh]);

  async function refresh() {
    if (busy.current) return;
    busy.current = true;
    setPull(0);
    setStatus("Yenileniyor…");
    hapticTap();
    try {
      await callbacks.current.onRefresh();
      setStatus("Akış yenilendi");
    } catch {
      setStatus("Akış yenilenemedi");
      toast.error("Akış yenilenemedi. Tekrar dene.");
    } finally { busy.current = false; }
  }

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let start: { x: number; y: number; atTop: boolean } | null = null;
    let distance = 0;
    let moved = false;
    let wasPull = false;
    function begin(event: TouchEvent) {
      start = null;
      distance = 0;
      moved = false;
      wasPull = false;
      if (busy.current || event.touches.length !== 1 || !window.matchMedia("(max-width: 1023px) and (pointer: coarse)").matches) return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest("a,button,input,textarea,select,video,[role=slider],[role=dialog]")) return;
      for (let parent: Element | null = target; parent && parent !== element; parent = parent.parentElement) {
        if (parent.scrollWidth > parent.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(parent).overflowX)) return;
      }
      const touch = event.touches[0];
      if (touch) { start = { x: touch.clientX, y: touch.clientY, atTop: window.scrollY <= 1 }; setStatus(""); }
    }
    function move(event: TouchEvent) {
      if (event.touches.length !== 1) { cancel(); return; }
      const touch = event.touches[0];
      if (!start || !touch) return;
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      moved ||= Math.abs(dx) > 12 || Math.abs(dy) > 12;
      distance = start.atTop ? pullDistance(dx, dy) : 0;
      wasPull ||= distance > 8;
      if (distance > 8 || swipeStep(dx, dy)) { if (event.cancelable) event.preventDefault(); }
      setPull(distance);
    }
    function end(event: TouchEvent) {
      const touch = event.changedTouches[0];
      const origin = start;
      start = null;
      setPull(0);
      if (!origin || !touch) return;
      if (distance >= 72) void refresh();
      else if (!wasPull) {
        const step = swipeStep(touch.clientX - origin.x, touch.clientY - origin.y);
        if (step) callbacks.current.onSwipe(step);
      }
    }
    function cancel() { start = null; distance = 0; setPull(0); }
    function preventClick(event: MouseEvent) { if (moved) { event.preventDefault(); event.stopPropagation(); moved = false; } }
    element.addEventListener("touchstart", begin, { passive: true });
    element.addEventListener("touchmove", move, { passive: false });
    element.addEventListener("touchend", end);
    element.addEventListener("touchcancel", cancel);
    element.addEventListener("click", preventClick, true);
    return () => {
      element.removeEventListener("touchstart", begin);
      element.removeEventListener("touchmove", move);
      element.removeEventListener("touchend", end);
      element.removeEventListener("touchcancel", cancel);
      element.removeEventListener("click", preventClick, true);
    };
  }, []);

  return (
    <div ref={root} data-testid="mobile-feed-gestures">
      <div role="status" aria-live="polite" className="flex items-end justify-center overflow-hidden text-primary" style={{ height: pull > 0 ? pull : status === "Yenileniyor…" ? 44 : 0 }}>
        <Loader2 aria-hidden="true" className={status === "Yenileniyor…" ? "mb-2 size-6 animate-spin" : "mb-2 size-6"} style={pull > 0 ? { transform: `rotate(${pull * 4}deg)`, opacity: Math.min(1, pull / 72) } : undefined} />
        <span className="sr-only">{pull > 0 ? (pull >= 72 ? "Yenilemek için bırak" : "Yenilemek için aşağı çek") : status}</span>
      </div>
      {children}
    </div>
  );
}