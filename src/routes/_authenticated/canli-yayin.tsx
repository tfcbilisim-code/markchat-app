import { createFileRoute, redirect } from "@tanstack/react-router";

// Broadcasting was removed; the old address leads to the feed.
export const Route = createFileRoute("/_authenticated/canli-yayin")({
  beforeLoad: () => {
    throw redirect({ to: "/akis", search: { tab: "all", game: "" }, replace: true });
  },
});
