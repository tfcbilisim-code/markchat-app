import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";

import tick from "@/assets/shop/verified-tick.png.asset.json";

import { badgesQuery, wornBadgesQuery } from "@/lib/data";
import { shopBadgeById } from "@/lib/shop-items";
import { cn } from "@/lib/utils";

/** Verified tick, MarkChat admin mark and the market badge the player wears, shown next to their name. */
export function UserBadges({ userId, full, className }: { userId: string; full?: boolean; className?: string }) {
  const { data } = useQuery(badgesQuery);
  const worn = useQuery(wornBadgesQuery);
  const badges = data?.get(userId);
  const shopBadge = shopBadgeById(worn.data?.get(userId));
  if (!badges && !shopBadge) return null;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 align-middle", className)}>
      {badges?.includes("verified") ? (
        <img src={tick.url} alt="Onaylı hesap" className="size-[0.9em] shrink-0 object-contain" />
      ) : null}
      {shopBadge ? (
        <img src={shopBadge.url} alt={`Rozet: ${shopBadge.name}`} title={shopBadge.name} data-testid="worn-badge" className="size-[1.25em] shrink-0 object-contain" />
      ) : null}
      {badges?.includes("admin") ? (
        <span title="MarkChat Admin" className="inline-flex items-center gap-1 rounded-full bg-primary/15 py-0.5 pl-0.5 pr-1.5 text-xs font-bold text-primary">
          <span className="flex size-[1.35em] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><UserRound className="size-[0.95em]" strokeWidth={2.75} aria-hidden="true" /></span>
          <span className={full ? undefined : "sr-only"}>MarkChat Admin</span>
        </span>
      ) : null}
    </span>
  );
}
