import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Share2 } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { followingIdsQuery, type Author } from "@/lib/data";
import { cn } from "@/lib/utils";

import { FollowButton } from "./follow-button";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";

/** The pill under a feed card's media that leads to writing (a comment, or the room chat). */
export const FEED_PROMPT = "flex h-10 w-full min-w-0 items-center rounded-full bg-secondary px-4 text-left text-sm italic text-muted-foreground";
/** One action in the bottom row of a feed card. */
export const FEED_ACTION = "inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-primary/10";

/** Shares an in-app page through the phone's share sheet, or copies its link where there is none. */
export async function shareLink(title: string, path: string) {
  const url = new URL(path, window.location.origin).toString();
  try {
    if (navigator.share) await navigator.share({ title, url });
    else {
      await navigator.clipboard.writeText(url);
      toast.success("Bağlantı kopyalandı");
    }
  } catch (e) {
    if (!(e instanceof DOMException && e.name === "AbortError")) toast.error("Paylaşılamadı");
  }
}

export function ShareButton({ title, path, className }: { title: string; path: string; className?: string }) {
  return <button type="button" onClick={() => void shareLink(title, path)} className={cn(FEED_ACTION, className)}><Share2 className="size-5" aria-hidden="true" />Paylaş</button>;
}

export function LiveBadge({ className }: { className?: string }) {
  return <span className={cn("rounded bg-destructive px-1.5 py-0.5 text-xs font-extrabold tracking-wide text-destructive-foreground", className)}>CANLI</span>;
}

/** The top row every feed card shares (posts and live rooms): avatar, name, a line under it, follow and the menu. */
export function FeedCardHead({ person, subtitle, menu }: { person: Author; subtitle: ReactNode; menu?: ReactNode }) {
  const me = useMe();
  const following = useQuery(followingIdsQuery(me.id));
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 px-4 pt-4 sm:px-5">
      <Link to="/u/$username" params={{ username: person.username }} aria-label={`${person.username} profili`}>
        <UserAvatar person={person} className="size-11" />
      </Link>
      <div className="min-w-0">
        <Link to="/u/$username" params={{ username: person.username }} className="flex min-w-0 items-center gap-1 font-semibold hover:text-primary">
          <span className="truncate">{person.username}</span>
          <UserBadges userId={person.id} />
        </Link>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {following.data ? <FollowButton targetId={person.id} following={following.data.includes(person.id)} className="h-8 px-3" /> : <span />}
      {menu ?? <span />}
    </div>
  );
}
