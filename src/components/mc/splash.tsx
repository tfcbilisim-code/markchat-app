import { useEffect, useState } from "react";

import opening from "@/assets/intro/markchat-opening.png.asset.json";

/** When the opening picture starts to fade and when it is gone, in milliseconds. */
export const SPLASH_FADE_AT = 600;
export const SPLASH_GONE_AT = 1100;

/** Static opening picture: no skip control; it fades out smoothly instead of cutting away. */
export function Splash() {
  const [phase, setPhase] = useState<"shown" | "fading" | "gone">("shown");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("baloncuk") === "1") {
      setPhase("gone");
      return;
    }
    const fade = window.setTimeout(() => setPhase("fading"), SPLASH_FADE_AT);
    const end = window.setTimeout(() => setPhase("gone"), SPLASH_GONE_AT);
    return () => { window.clearTimeout(fade); window.clearTimeout(end); };
  }, []);
  if (phase === "gone") return null;
  return (
    <div data-testid="splash" data-phase={phase} translate="no"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-background transition-opacity duration-700 ease-out ${phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      <div className="relative w-[300px] max-w-[80vw]">
        <img src={opening.url} alt="MarkChat açılış ekranı" width={789} height={656}
          fetchPriority="high" className="h-auto w-full object-contain"
          onError={() => setPhase("gone")} />
        <span aria-hidden="true" data-testid="splash-light" className="splash-logo-light" />
      </div>
    </div>
  );
}
