import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import { claimReferral } from "@/lib/data";
import { takeRememberedInvite } from "@/lib/invites";

/** After sign-in, applies an invite code remembered from the invite link (once). */
export function useReferralClaim(enabled = true) {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const code = takeRememberedInvite();
    if (!code) return;
    claimReferral(code)
      .then(async () => {
        toast.success("Davet ödülün hesabına eklendi");
        await Promise.all([client.invalidateQueries({ queryKey: ["wallet"] }), client.invalidateQueries({ queryKey: ["referrals"] })]);
      })
      .catch(() => {
        // Existing accounts or invalid codes simply get no reward.
      });
  }, [client, enabled]);
}
