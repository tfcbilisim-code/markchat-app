import { useEffect, useState } from "react";

import opening from "@/assets/intro/mushroom-opening.png.asset.json";

/** When the opening picture starts to fade and when it is gone, in milliseconds. */
export const SPLASH_FADE_AT = 2200;
export const SPLASH_GONE_AT = 3000;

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
      <img src={opening.url} alt="MarkChat açılış ekranı" width={1000} height={1000}
        fetchPriority="high" className="w-full max-w-[480px] object-contain"
        onError={() => setPhase("gone")} />
    </div>
  );
}
