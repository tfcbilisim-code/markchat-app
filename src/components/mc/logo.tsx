import { useId } from "react";

import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  // Unique per instance: a gradient inside a hidden copy of the logo cannot paint the visible one.
  const gradientId = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-8", className)}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--ember)" />
          <stop offset=".55" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--primary-glow)" />
        </linearGradient>
      </defs>
      <path
        d="M10 10h44a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H31L19 59V48h-9a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6z"
        fill={`url(#${gradientId})`}
      />
      <path d="M17 39V20h5l10 10.500L42 20h5v19h-5.500V29.500L32 39l-9.500-9.500V39z" fill="var(--background)" />
    </svg>
  );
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
