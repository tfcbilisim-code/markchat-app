import type { ReactNode } from "react";

import { chatBubbleById, chatBubbleStyle } from "@/lib/shop-items";
import { cn } from "@/lib/utils";

/** A message body: the sender's worn bubble artwork when they have one, the plain themed bubble otherwise. */
export function BubbleBox({ bubbleId, className, children }: { bubbleId: number | null | undefined; className?: string; children: ReactNode }) {
  const bubble = chatBubbleById(bubbleId);
  if (!bubble) return <div translate="no" className={cn("rounded-2xl bg-bubble px-3.5 py-2 text-sm text-bubble-foreground", className)}>{children}</div>;
  return (
    <div translate="no" data-testid="art-bubble" style={chatBubbleStyle(bubble)} className="min-w-40 text-sm font-medium text-bubble-art [text-shadow:0_1px_2px_rgb(0_0_0/0.75)]">
      <div className="-mx-4 -my-1.5 min-h-5">{children}</div>
    </div>
  );
}
