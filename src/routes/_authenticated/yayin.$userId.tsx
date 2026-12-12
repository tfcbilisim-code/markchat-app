import { createFileRoute, redirect } from "@tanstack/react-router";

// Broadcast pages were removed; old links lead to the feed.
export const Route = createFileRoute("/_authenticated/yayin/$userId")({
  beforeLoad: () => {
    throw redirect({ to: "/akis", replace: true });
  },
});
