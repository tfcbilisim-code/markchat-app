import { cn } from "@/lib/utils";

/** The green creeper face used as the Minecraft section logo: a flat vector, a rounded green tile with one dark face shape. */
export function CreeperLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="creeper-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7be04a" />
          <stop offset="1" stopColor="#3fa82a" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="12" fill="url(#creeper-skin)" />
      <path
        fill="#0f2309"
        d="M13 16h13v13H13zM38 16h13v13H38zM26 29h12v7h7v17h-7v-6H26v6h-7V36h7z"
      />
    </svg>
  );
}
