import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Check, Copy, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { FollowButton } from "@/components/mc/follow-button";
import { TrendingGames } from "@/components/mc/trending";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { UserBadges } from "@/components/mc/user-badges";
import { Button } from "@/components/ui/button";
import { playersQuery } from "@/lib/data";
import { isGuestMode } from "@/lib/guest-access";

const searchSchema = z.object({ q: fallback(z.string(), "").default("") });

export const Route = createFileRoute("/_authenticated/kesfet")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Keşfet — MarkChat" },
      { name: "description", content: "Oyuncuları ara, takip et ve gündemdeki oyunları gör." },
      { property: "og:title", content: "Keşfet — MarkChat" },
      { property: "og:description", content: "Oyuncuları ara, takip et ve gündemdeki oyunları gör." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DiscoverPage,
});

function InviteButton() {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      className="rounded-full font-bold"
      onClick={() => {
        void navigator.clipboard.writeText(window.location.origin).then(
          () => {
            setCopied(true);
            toast.success("Davet bağlantısı kopyalandı");
          },
          () => toast.error("Bağlantı kopyalanamadı"),
        );
      }}
    >
      {copied ? <Check /> : <Copy />} Davet bağlantısını kopyala
    </Button>
  );
}

  const me = useMe();
  const guest = isGuestMode();
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(q);
  const players = useQuery({ ...playersQuery(me.id, q), enabled: !guest });
  const players = useQuery(playersQuery(me.id, q));

  // Typing updates the URL after a short pause, so a search can be shared or reloaded.
  useEffect(() => {
    if (text === q) return;
    const timer = setTimeout(() => void navigate({ to: ".", search: { q: text }, replace: true }), 300);
    return () => clearTimeout(timer);
  }, [text, q, navigate]);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Keşfet</h1>
        <p className="mt-1 text-sm text-muted-foreground">Oyuncuları bul, takip et, birlikte oyna.</p>
      </div>

      {/* Phones search from the top bar; this field is for the wide layout, which has no top bar. */}
      <div className="relative hidden lg:block">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-primary" />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Kullanıcı adı veya isim ara"
          aria-label="Oyuncu ara"
          className="panel h-12 w-full pl-11 pr-4 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="xl:hidden">
        <TrendingGames />
      </div>

      {guest || players.isPending || players.isError ? (
        <ListSkeleton rows={2} />
      ) : players.isError ? (
        <LoadError onRetry={() => void players.refetch()} />
      ) : players.data.length === 0 ? (
        q ? (
          <EmptyState icon={Search} title="Sonuç bulunamadı" text={`"${q}" ile eşleşen bir oyuncu yok.`} />
        ) : (
          <EmptyState
            icon={Users}
            title="Buradaki ilk oyuncusun"
            text="Henüz başka üye yok. Arkadaşlarını davet et, topluluğu sen başlat."
          >
            <InviteButton />
          </EmptyState>
        )
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {players.data.map((p) => (
            <li key={p.id} className="panel p-4">
              <Link
                to="/u/$username"
                params={{ username: p.username }}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 hover:text-primary"
              >
                <UserAvatar person={p} className="size-12" />
                <span className="min-w-0">
                  <span className="flex min-w-0 items-center gap-1 font-semibold"><span className="truncate">{p.username}</span><UserBadges userId={p.id} /></span>
                  <span className="block truncate text-xs text-muted-foreground">@{p.username}</span>
                </span>
              </Link>
              {p.bio ? <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{p.bio}</p> : null}
              {p.favorite_games.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.favorite_games.slice(0, 3).map((g) => (
                    <span key={g} className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium">
                      {g}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="mt-4">
                <FollowButton targetId={p.id} following={p.followedByMe} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
