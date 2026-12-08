import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/mc/app-shell";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/data";

// Signed-in area. Client-only: the session lives in the browser, so the server cannot check it.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  component: AuthenticatedLayout,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function AuthenticatedLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
