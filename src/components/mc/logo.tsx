import mark from "@/assets/brand/markchat-mark-2.png.asset.json";
import { cn } from "@/lib/utils";

/** The MarkChat speech-bubble mark from the official logo. */
export function LogoMark({ className }: { className?: string }) {
  return <img src={mark.url} alt="" aria-hidden="true" className={cn("size-8 shrink-0 rounded-[22%] object-cover", className)} />;
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-xl font-bold tracking-tight">
        Mark<span className="text-ember-gradient">Chat</span>
      </span>
    </span>
  );
}
