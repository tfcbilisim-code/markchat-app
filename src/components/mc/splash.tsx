import { useEffect, useState } from "react";

import opening from "@/assets/intro/markchat-opening.png.asset.json";

/** Static opening picture: no autoplay dependency and no skip control. */
export function Splash() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const fallback = window.setTimeout(() => setGone(true), 3000);
    return () => window.clearTimeout(fallback);
  }, []);
  if (gone) return null;
  return (
    <div data-testid="splash" className="fixed inset-0 z-[100] flex items-center justify-center bg-background">
      <img src={opening.url} alt="MarkChat açılış ekranı" width={768} height={768}
        fetchPriority="high" className="w-full max-w-[480px] object-contain"
        onError={() => setGone(true)} />
    </div>
  );
}
