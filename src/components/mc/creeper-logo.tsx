import { cn } from "@/lib/utils";

// 8×8 creeper face: "x" is the dark face, digits pick a shade of green so the skin looks pixelated.
const FACE = [
  "01201210",
  "2xx12xx1",
  "1xx20xx2",
  "012xx102",
  "20xxxx01",
  "12xxxx20",
  "01x21x12",
  "20121021",
];
const GREENS = ["#5fc636", "#4aa82a", "#7ad94a"];

/** The green creeper face used as the Minecraft section logo. */
export function CreeperLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true" className={cn("rounded-sm", className)}>
      {FACE.flatMap((row, y) => [...row].map((cell, x) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={cell === "x" ? "#0d1a08" : GREENS[Number(cell)]} />
      )))}
    </svg>
  );
}
