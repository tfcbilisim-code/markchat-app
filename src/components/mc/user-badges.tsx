import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, UserRound } from "lucide-react";

import { badgesQuery } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Verified tick (brand orange) and MarkChat admin mark for accounts that were granted them. */
export function UserBadges({ userId, full, className }: { userId: string; full?: boolean; className?: string }) {
  const { data } = useQuery(badgesQuery);
  const badges = data?.get(userId);
  if (!badges) return null;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 align-middle", className)}>
      {badges.includes("verified") ? (
        <BadgeCheck role="img" aria-label="Onaylı hesap" className="size-[1.15em] shrink-0 fill-verified text-background" />
      ) : null}
      {badges.includes("admin") ? (
        <span title="MarkChat Admin" className="inline-flex items-center gap-1 rounded-full bg-primary/15 py-0.5 pl-0.5 pr-1.5 text-xs font-bold text-primary">
          <span className="flex size-[1.35em] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><UserRound className="size-[0.95em]" strokeWidth={2.75} aria-hidden="true" /></span>
          <span className={full ? undefined : "sr-only"}>MarkChat Admin</span>
        </span>
      ) : null}
    </span>
  );
}
