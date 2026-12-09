import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { profilePageQuery, walletQuery, xpQuery } from "@/lib/data";
import { levelProgress } from "@/lib/levels";

import { useMe } from "./use-me";
import { SidebarIcon } from "./sidebar-icon";
import { ProfilePet } from "./profile-pet";
import { useMediaUrl, UserAvatar } from "./user-avatar";

export function SidebarProfile({ onOpen }: { onOpen?: () => void }) {
  const me = useMe();
  const cover = useMediaUrl(me.cover_url);
  const xp = useQuery(xpQuery(me.id));
  const page = useQuery(profilePageQuery(me.id, me.username));
  const wallet = useQuery(walletQuery(me.id));
  const progress = xp.data === undefined ? null : levelProgress(xp.data);

  return (
    <section aria-label="Profil özeti" className="relative isolate rounded-lg border border-border bg-card text-foreground">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-lg">
        {cover ? <img src={cover} alt="Profil arka planı" className="size-full object-cover" /> : null}
        {cover ? <div className="absolute inset-0 bg-sidebar-cover/80" /> : null}
      </div>
      <Button asChild variant="ghost" className="h-auto w-full justify-start rounded-lg px-5 pb-4 pt-7 hover:bg-accent/20">
        <Link to="/u/$username" params={{ username: me.username }} onClick={onOpen} aria-label="Profilimi aç">
          <span className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4">
            <span className="relative"><UserAvatar person={me} className="ml-1 size-16 text-2xl ring-2 ring-card" /><ProfilePet id={me.profile_pet} className="pointer-events-none absolute -bottom-3 -right-3 size-8" /></span>
            <span className="min-w-0 text-left">
              <span className="block truncate text-lg font-bold">{me.display_name || me.username}</span>
              <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">@{me.username}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
          </span>
        </Link>
      </Button>
      <div className="px-4 pb-4">
        <div className="mb-5 mt-2 grid grid-cols-3 divide-x divide-border/60 text-center">
          {[
            { label: "Takipçi", value: page.data?.followers },
            { label: "Takip", value: page.data?.following },
            { label: "Gönderi", value: page.data?.posts },
          ].map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <p className="text-xl font-bold tabular-nums">{value ?? "—"}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        <Button asChild variant="ghost" className="grid h-auto w-full grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-full bg-background/60 px-3 py-2.5 hover:bg-background/80">
          <Link to="/u/$username" params={{ username: me.username }} hash="seviye" onClick={onOpen} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <span className="min-w-0">
          {progress ? (
            <>
              <span className="flex items-center gap-2 text-xs">
                <span className="shrink-0 rounded-full border border-border px-2 py-1 font-bold">
                  Sv. {progress.level}
                </span>
                <span className="min-w-0 font-semibold tabular-nums">{progress.into} / {progress.span} XP</span>
              </span>
              <Progress value={progress.percent} aria-label="Seviye ilerlemesi" className="mt-2 h-1.5" />
            </>
          ) : xp.isError ? (
            <span className="text-xs text-muted-foreground">Seviye bilgisi yüklenemedi</span>
          ) : (
            <span className="block h-8 animate-pulse rounded bg-muted" aria-label="Seviye yükleniyor" />
          )}
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </Button>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <span className="flex min-w-0 items-center gap-2 text-lg font-bold tabular-nums">
            <SidebarIcon name="coin" className="size-7" />
            {wallet.data ? Math.max(0, wallet.data.balance).toLocaleString("tr-TR") : "—"}
            <span className="sr-only">jeton</span>
          </span>
          <Button asChild size="sm" className="shrink-0 rounded-full font-bold">
            <Link to="/magaza" onClick={onOpen}><SidebarIcon name="shop" className="size-6" /> Mağaza</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}