import { cn } from "@/lib/utils";
import headerLogo from "@/assets/brand/markchat-header-logo.png.asset.json";
import headerSymbol from "@/assets/brand/markchat-header-symbol.png.asset.json";

/** Web üst menüsündeki logo (yazısız, sadece yüklediğin görsel) */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src={headerLogo.url}
      alt="MarkChat"
      width={1834}
      height={390}
      fetchPriority="high"
      className={cn("h-auto w-[190px] max-w-full object-contain", className)}
    />
  );
}

/** Diğer yerlerde kullanılan kare logo simgesi */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src={headerSymbol.url}
      alt=""
      aria-hidden="true"
      width={399}
      height={390}
      className={cn("size-8 shrink-0 rounded-lg object-contain", className)}
    />
  );
}
