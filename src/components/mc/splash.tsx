import { useEffect, useRef, useState } from "react";

import opening from "@/assets/intro/markchat-opening.mp4.asset.json";

/** Play once per app opening; failed playback must never block entry. */
export function Splash() {
  const video = useRef<HTMLVideoElement>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setGone(true);
      return;
    }
    const fallback = window.setTimeout(() => setGone(true), 5000);
    void video.current?.play().catch(() => setGone(true));
    return () => window.clearTimeout(fallback);
  }, []);
  if (gone) return null;
  return (
    <div
      data-testid="splash"
      className="fixed inset-0 z-[100] bg-background"
    >
      <video ref={video} src={opening.url} autoPlay muted playsInline preload="auto"
        aria-label="MarkChat giriş animasyonu" width={1080} height={1920}
        className="size-full object-contain" onEnded={() => setGone(true)} onError={() => setGone(true)} />
      <button type="button" onClick={() => setGone(true)}
        className="absolute right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] rounded-full bg-background/90 px-4 py-2 text-sm text-foreground">
        Animasyonu atla
      </button>
    </div>
  );
}
