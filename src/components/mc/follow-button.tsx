import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setFollow } from "@/lib/data";

import { useMe } from "./use-me";

export function FollowButton({
  targetId,
  following,
  size = "sm",
}: {
  targetId: string;
  following: boolean;
  size?: "sm" | "default";
}) {
  const me = useMe();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (next: boolean) => setFollow(me.id, targetId, next),
    onError: () => toast.error("İşlem tamamlanamadı"),
    onSettled: () =>
      Promise.all([
        invalidateActivityRewards(queryClient),
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
        queryClient.invalidateQueries({ queryKey: ["players"] }),
        queryClient.invalidateQueries({ queryKey: ["posts"] }),
      ]),
  });
  if (targetId === me.id) return null;
  const isFollowing = mutation.isPending ? (mutation.variables ?? following) : following;
  return (
    <Button
      type="button"
      size={size}
      variant={isFollowing ? "secondary" : "default"}
      className="rounded-full font-semibold"
      disabled={mutation.isPending}
      aria-pressed={isFollowing}
      onClick={() => mutation.mutate(!isFollowing)}
    >
      {isFollowing ? <UserCheck /> : <UserPlus />}
      {isFollowing ? "Takiptesin" : "Takip et"}
    </Button>
  );
}
