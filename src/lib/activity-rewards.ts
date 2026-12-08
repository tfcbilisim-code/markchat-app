import type { QueryClient } from "@tanstack/react-query";

export function invalidateActivityRewards(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["wallet"] }),
    queryClient.invalidateQueries({ queryKey: ["xp"] }),
  ]);
}