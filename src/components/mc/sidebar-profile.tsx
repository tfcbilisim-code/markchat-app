import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Trophy } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import { xpQuery } from "@/lib/data";
import { levelProgress } from "@/lib/levels";

import { useMe } from "./use-me";
import { useMediaUrl, UserAvatar } from "./user-avatar";

export function SidebarProfile({ onOpen }: { onOpen?: () => void }) {
  const me = useMe();
  const cover = useMediaUrl(me.cover_url);
  const xp = useQuery(xpQuery(me.id));
  const progress = xp.data === undefined ? null : levelProgress(xp.data);

  return (
    <Link
      to="/u/$username"
      params={{ username: me.username }}
      onClick={onOpen}
      aria-label="Profilimi aç"
      className="block rounded-lg border border-border bg-card transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative h-24 overflow-hidden rounded-t-lg bg-muted">
        {cover ? <img src={cover} alt="Profil arka planı" className="size-full object-cover" /> : null}
      </div>
      <div className="relative px-4 pb-4">
        <div className="-mt-7 flex items-end justify-between gap-3">
          <UserAvatar person={me} className="ml-2 size-14 text-xl ring-4 ring-card" />
          <ChevronRight className="mb-1 size-4 shrink-0 text-muted-foreground" />
        </div>
        <p className="mt-3 truncate text-base font-bold">{me.display_name || me.username}</p>
        <p className="truncate text-xs text-muted-foreground">@{me.username}</p>
        <div className="mt-3 min-h-10">
          {progress ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-primary">
                  <Trophy className="size-3.5" /> Seviye {progress.level}
                </span>
                <span className="text-muted-foreground tabular-nums">{progress.into} / {progress.span} XP</span>
              </div>
              <Progress value={progress.percent} aria-label="Seviye ilerlemesi" className="mt-2 h-1.5" />
            </>
          ) : xp.isError ? (
            <p className="text-xs text-muted-foreground">Seviye bilgisi yüklenemedi</p>
          ) : (
            <div className="h-8 animate-pulse rounded bg-muted" aria-label="Seviye yükleniyor" />
          )}
        </div>
      </div>
    </Link>
  );
}