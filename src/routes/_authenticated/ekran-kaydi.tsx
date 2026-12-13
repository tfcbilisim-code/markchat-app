import { createFileRoute, redirect } from "@tanstack/react-router";

// Screen recording was removed; the old address leads to the video editor.
export const Route = createFileRoute("/_authenticated/ekran-kaydi")({
  beforeLoad: () => {
    throw redirect({ to: "/editor", replace: true });
  },
});
