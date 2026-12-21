import { cn } from "@/lib/utils";

/** Web üst menüsündeki logo (yazısız, sadece yüklediğin görsel) */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/web-logo.png"
      alt="MarkChat"
      className={cn("h-9 w-auto max-w-[180px] shrink-0 object-contain", className)}
    />
  );
}

/** Diğer yerlerde kullanılan kare logo simgesi */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/web-logo.png"
      alt=""
      aria-hidden="true"
      className={cn("size-8 shrink-0 rounded-lg object-contain", className)}
    />
  );
}
