import type { CSSProperties } from "react";

import grid from "@/assets/market/grid.jpg.asset.json";

/** The dark squared backdrop behind every frame, pet and decoration preview. */
export const MARKET_GRID: CSSProperties = {
  backgroundImage: `url(${grid.url})`,
  backgroundSize: "cover",
  backgroundPosition: "center",
};
