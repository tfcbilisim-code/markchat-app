import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { LevelBar } from "@/components/mc/level-bar";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { meQuery, myStatsQuery, xpQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/istatistikler")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await Promise.all([context.queryClient.ensureQueryData(myStatsQuery(me.id)), context.queryClient.ensureQueryData(xpQuery(me.id))]);
  },
  head: () => pageHead("İstatistiklerim", "Gönderilerin, beğenilerin, takipçilerin ve XP'n tek sayfada."),
  component: Stats,
});

function Stats() {
  const me = useMe();
  const { data: stats } = useSuspenseQuery(myStatsQuery(me.id));
  const { data: xp } = useSuspenseQuery(xpQuery(me.id));
  const items = [
    { label: "Toplam XP", value: xp },
    { label: "Gönderi", value: stats.posts },
    { label: "Aldığın beğeni", value: stats.likes },
    { label: "Gönderilerine yorum", value: stats.comments },
    { label: "Takipçi", value: stats.followers },
    { label: "Takip ettiğin", value: stats.following },
    { label: "Takım ilanı", value: stats.listings },
    { label: "Topluluk üyeliği", value: stats.communities },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex items-center gap-3">
        <SidebarIcon name="menu-stats" className="size-10" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">İstatistiklerim</h1>
          <p className="text-sm text-muted-foreground">Hesabındaki gerçek etkinliklerden hesaplanır.</p>
        </div>
      </header>
      <section className="panel p-5"><LevelBar xp={xp} /></section>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="panel p-4">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">{item.value.toLocaleString("tr-TR")}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
