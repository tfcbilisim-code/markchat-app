import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/mc/app-shell";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { supabase } from "@/integrations/supabase/client";
import { amIBanned, meQuery } from "@/lib/data";
import { stopRecording } from "@/lib/recording-session";

// Signed-in area. Client-only: the session lives in the browser, so the server cannot check it.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    // A suspended account is signed out; the database already refuses its reads and writes.
    if (await amIBanned(data.user.id)) {
      await supabase.auth.signOut({ scope: "local" });
      toast.error("Hesabın askıya alındı.");
      throw redirect({ to: "/auth" });
    }
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: AuthenticatedLayout,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function AuthenticatedLayout() {
  // Leaving the signed-in area (sign-out) ends a running screen recording so the screen is never left shared.
  useEffect(() => stopRecording, []);
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
