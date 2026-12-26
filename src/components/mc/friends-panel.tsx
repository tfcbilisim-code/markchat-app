import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { playersQuery } from "@/lib/data";
import { ListSkeleton, LoadError } from "./empty-state";
import { FollowButton } from "./follow-button";
import { UserAvatar } from "./user-avatar";
import { UserBadges } from "./user-badges";
import { useMe } from "./use-me";

/** Only mounts while open; reuses the existing real-player list without a search. */
export function FriendsPanel({ onOpenProfile }: { onOpenProfile: () => void }) {
  const me = useMe();
  const players = useQuery(playersQuery(me.id, ""));
  if (players.isPending) return <ListSkeleton rows={5} />;
  if (players.isError) return <LoadError onRetry={() => void players.refetch()} />;
  if (!players.data.length) return <p className="px-4 py-10 text-center text-sm text-muted-foreground">Henüz başka oyuncu yok.</p>;
  return (
    <ul aria-label="Kullanıcılar" className="divide-y divide-border">
      {players.data.map((player) => (
        <li key={player.id} className="flex items-center gap-3 px-4 py-4">
          <Link to="/u/$username" params={{ username: player.username }} onClick={onOpenProfile} className="flex min-w-0 flex-1 items-center gap-3">
            <UserAvatar person={player} className="size-11 shrink-0" />
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-sm font-semibold"><span className="truncate" translate="no">{player.username}</span><UserBadges userId={player.id} /></span>
              <span className="block truncate text-xs text-muted-foreground" translate="no">@{player.username}</span>
            </span>
          </Link>
          {me.is_guest ? null : <FollowButton targetId={player.id} following={player.followedByMe} className="shrink-0 px-2 [&_svg]:hidden" />}
        </li>
      ))}
    </ul>
  );
}