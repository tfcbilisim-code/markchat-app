import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { listLive } from "@/lib/streaming.functions";
import { UserAvatar } from "./user-avatar";

/** Players broadcasting right now; renders nothing when nobody is live. */
export function LiveNow() {
  const list = useServerFn(listLive);
  const live = useQuery({ queryKey: ["live-streams"], queryFn: () => list(), refetchInterval: 30_000, staleTime: 15_000, retry: false });
  if (!live.data || live.data.length === 0) return null;
  return (
    <section aria-labelledby="live-now-title" className="panel space-y-3 p-4">
      <h2 id="live-now-title" className="flex items-center gap-2 text-sm font-bold"><span className="size-2 rounded-full bg-destructive motion-safe:animate-pulse" aria-hidden="true" />Canlı yayınlar</h2>
      <ul className="flex gap-3 overflow-x-auto pb-1">
        {live.data.map((s) => (
          <li key={s.userId} className="w-40 shrink-0">
            <Link to="/yayin/$userId" params={{ userId: s.userId }} className="block rounded-lg border border-border bg-secondary p-3 hover:border-primary">
              <span className="relative mx-auto block w-fit">
                <UserAvatar person={s} className="size-14" />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-destructive px-1.5 text-[0.625rem] font-bold text-destructive-foreground">CANLI</span>
              </span>
              <span className="mt-3 block truncate text-center text-sm font-bold">{s.display_name || s.username}</span>
              <span className="block truncate text-center text-xs text-muted-foreground">{s.title || "Yayında"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
