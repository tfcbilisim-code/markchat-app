import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { communitiesQuery, conversationsQuery, gameRoomsQuery, myRoomsQuery, postsQuery } from "@/lib/data";

const WARM_FOR_MS = 20_000;

/**
 * Once the first screen is up and the phone is idle, fetch the code of the main sections and the
 * lists behind them, so a tap on the bottom bar opens at once instead of waiting for a download.
 */
export function useWarmTabs(meId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  useEffect(() => {
    const warm = () => {
      const ignore = () => undefined;
      void router.preloadRoute({ to: "/akis", search: { tab: "all", game: "" } }).catch(ignore);
      void router.preloadRoute({ to: "/oyunlar", search: { oyun: "tumu", sekme: "odalar" } }).catch(ignore);
      void router.preloadRoute({ to: "/topluluk" }).catch(ignore);
      void router.preloadRoute({ to: "/mesajlar" }).catch(ignore);
      void router.preloadRoute({ to: "/bildirimler" }).catch(ignore);
      void queryClient.prefetchQuery({ ...postsQuery(meId, { scope: "all", game: "" }), staleTime: WARM_FOR_MS });
      void queryClient.prefetchQuery({ ...communitiesQuery(meId, ""), staleTime: WARM_FOR_MS });
      void queryClient.prefetchQuery({ ...conversationsQuery(meId), staleTime: WARM_FOR_MS });
      void queryClient.prefetchQuery({ ...myRoomsQuery(meId), staleTime: WARM_FOR_MS });
      void queryClient.prefetchQuery({ ...gameRoomsQuery, staleTime: WARM_FOR_MS });
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warm, 1200);
    return () => window.clearTimeout(timer);
  }, [router, queryClient, meId]);
}
