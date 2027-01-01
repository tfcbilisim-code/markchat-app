import type { ReactNode } from "react";

import { chatBubbleById, chatBubbleStyle } from "@/lib/shop-items";
import { cn } from "@/lib/utils";

/** A message body: the sender's worn bubble artwork when they have one, the plain themed bubble otherwise. */
export function BubbleBox({ bubbleId, className, children }: { bubbleId: number | null | undefined; className?: string; children: ReactNode }) {
  const bubble = chatBubbleById(bubbleId);
  if (!bubble) return <div translate="no" className={cn("rounded-2xl bg-bubble px-3.5 py-2 text-sm text-bubble-foreground", className)}>{children}</div>;
  return (
    <div translate="no" data-testid="art-bubble" style={chatBubbleStyle(bubble)} className="relative min-w-40 text-sm font-medium text-bubble-art [text-shadow:0_1px_2px_rgb(0_0_0/0.75)]">
      <BubbleShine url={bubble.url} slice={bubble.slice} />
      <div className="relative -mx-4 -my-1.5 min-h-5">{children}</div>
    </div>
  );
}

/** The winter sweep over an art bubble, masked by the bubble picture and reaching over its border. */
function BubbleShine({ url, slice, scale = 0.15 }: { url: string; slice: readonly number[]; scale?: number }) {
  const [top, right, bottom, left] = slice.map((n) => -Math.round(n * scale));
  const mask = `url("${url}")`;
  return (
    <span aria-hidden="true" className="bubble-shine-mask pointer-events-none absolute" style={{ top, right, bottom, left, WebkitMaskImage: mask, maskImage: mask }}>
      <span className="bubble-shine absolute inset-0" />
    </span>
  );
}
