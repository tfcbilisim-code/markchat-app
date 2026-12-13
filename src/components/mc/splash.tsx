import { useEffect, useState } from "react";

import mark from "@/assets/brand/markchat-splash-mark.png.asset.json";
import { cn } from "@/lib/utils";

/** The opening screen: the bubble mark and the name on the app colour, shown briefly each time the app starts. */
export function Splash() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  useEffect(() => {
    const fade = window.setTimeout(() => setPhase("fade"), 1300);
    const gone = window.setTimeout(() => setPhase("gone"), 1700);
    return () => { window.clearTimeout(fade); window.clearTimeout(gone); };
  }, []);
  if (phase === "gone") return null;
  return (
    <div
      aria-hidden="true"
      data-testid="splash"
      className={cn("fixed inset-0 z-[100] flex flex-col items-center justify-center gap-10 bg-background transition-opacity duration-300", phase === "fade" && "pointer-events-none opacity-0")}
    >
      <img src={mark.url} alt="" width={176} height={176} fetchPriority="high" className="size-44 animate-splash-pop" />
      <p className="animate-splash-rise text-5xl font-extrabold italic tracking-tight text-foreground">MARK<span className="text-primary">CHAT</span></p>
    </div>
  );
}
