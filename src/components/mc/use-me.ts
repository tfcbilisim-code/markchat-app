import { useSuspenseQuery } from "@tanstack/react-query";

import { meQuery } from "@/lib/data";

/** The signed-in player's profile; the _authenticated layout loader preloads it. */
export function useMe() {
  return useSuspenseQuery(meQuery).data;
}
