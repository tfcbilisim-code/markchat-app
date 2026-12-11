import { createFileRoute } from "@tanstack/react-router";

import { EventBoard } from "@/components/mc/event-board";
import { eventsQuery, meQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/etkinlikler")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(eventsQuery(me.id, "event"));
  },
  head: () => pageHead("Etkinlikler", "Oyun geceleri ve buluşmalar: katıl ya da kendi etkinliğini oluştur."),
  component: () => <EventBoard kind="event" />,
});
