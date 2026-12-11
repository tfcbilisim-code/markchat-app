import { createFileRoute } from "@tanstack/react-router";

import { EventBoard } from "@/components/mc/event-board";
import { eventsQuery, meQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/turnuvalar")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(eventsQuery(me.id, "tournament"));
  },
  head: () => pageHead("Turnuvalar", "Oyuncuların düzenlediği turnuvalara katıl ya da kendi turnuvanı aç."),
  component: () => <EventBoard kind="tournament" />,
});
