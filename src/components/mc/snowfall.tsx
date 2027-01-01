import { useEffect, useState } from "react";

type Flake = { left: number; size: number; duration: number; delay: number; drift: number; opacity: number };

/** Light snow over the home screen; it never takes taps and stays off for players who reduce motion. */
export function Snowfall({ count = 36 }: { count?: number }) {
  // Flakes are made after mount so the server and browser render the same markup.
  const [flakes, setFlakes] = useState<Flake[]>([]);
  useEffect(() => {
    setFlakes(Array.from({ length: count }, () => ({
      left: Math.random() * 100,
      size: 3 + Math.random() * 5,
      duration: 9 + Math.random() * 10,
      delay: -Math.random() * 18,
      drift: (Math.random() - 0.5) * 80,
      opacity: 0.45 + Math.random() * 0.45,
    })));
  }, [count]);
  return (
    <div aria-hidden="true" data-testid="snowfall" className="snowfall pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.opacity, animationDuration: `${f.duration}s`, animationDelay: `${f.delay}s`, ["--drift" as string]: `${f.drift}px` }}
        />
      ))}
    </div>
  );
}
