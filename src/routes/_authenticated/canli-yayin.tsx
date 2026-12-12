import { createFileRoute, redirect } from "@tanstack/react-router";

// Broadcasting was removed; the old address leads to screen recording.
export const Route = createFileRoute("/_authenticated/canli-yayin")({
  beforeLoad: () => {
    throw redirect({ to: "/ekran-kaydi", replace: true });
  },
});
