import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { EmbeddedPlayer } from "@/components/mc/embedded-player";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { UserAvatar } from "@/components/mc/user-avatar";
import { liveStreamQuery, profileByIdQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import type { EmbeddedStream } from "@/lib/streaming";
export const Route = createFileRoute("/_authenticated/yayin/$userId")({
  head: () => pageHead("Ortak Yayın", "YouTube, Twitch, Kick ve Facebook yayınlarını izle; TikTok yayınına geç."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(liveStreamQuery(params.userId)),
  errorComponent: RouteError, notFoundComponent: RouteNotFound, component: WatchPage,
});
function WatchPage() {
  const { userId } = Route.useParams();
  const { data: stream } = useSuspenseQuery({ ...liveStreamQuery(userId), refetchInterval: 60_000 });
  const { data: owner } = useQuery(profileByIdQuery(userId));
  return <div className="mx-auto max-w-3xl space-y-4"><h1 className="text-xl font-bold">{stream?.title ?? "Ortak Yayın"}</h1>
    {stream ? <EmbeddedPlayer key={`${stream.platform}-${stream.target}`} stream={{ platform: stream.platform as EmbeddedStream["platform"], target: stream.target }} /> : <div className="panel p-6 text-center"><p>Bu yayın bağlantısı artık listelenmiyor.</p><Link to="/akis" className="mt-3 inline-block text-primary">Akışa dön</Link></div>}
    {owner ? <section className="panel flex items-center gap-3 p-4"><UserAvatar person={owner} className="size-12" /><div className="min-w-0"><p className="truncate font-bold">{owner.display_name || owner.username}</p><Link to="/u/$username" params={{ username: owner.username }} search={{ tab: undefined }} className="text-sm text-muted-foreground">@{owner.username}</Link></div></section> : null}
  </div>;
}
