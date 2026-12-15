import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { updateProfile, walletQuery } from "@/lib/data";
import { DECORATIONS } from "@/lib/decorations";
import { FRAMES } from "@/lib/frames";
import { MARKET_GRID } from "@/lib/market";
import { CHAT_BUBBLES, SHOP_BADGES } from "@/lib/shop-items";
import { cn } from "@/lib/utils";

import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

type Field = "avatar_frame" | "profile_decoration" | "chat_bubble" | "profile_badge";

/** Everything bought in the market, worn or taken off from the profile editor. Buying stays in the market. */
export function OwnedItems() {
  const me = useMe();
  const client = useQueryClient();
  const wallet = useQuery(walletQuery(me.id));
  const wear = useMutation({
    mutationFn: ({ field, id }: { field: Field; id: number | null }) =>
      updateProfile(me.id, field === "avatar_frame" ? { avatar_frame: id } : field === "chat_bubble" ? { chat_bubble: id } : field === "profile_badge" ? { profile_badge: id } : { profile_decoration: id }),
    onSuccess: async () => {
      toast.success("Profilin güncellendi");
      await Promise.all(["wallet", "me", "profile", "posts", "community-messages", "worn-badges"].map((key) => client.invalidateQueries({ queryKey: [key] })));
    },
    onError: (e) => toast.error(e.message),
  });
  const groups: { field: Field; title: string; worn: number | null; items: { id: number; name: string; url: string }[] }[] = [
    { field: "avatar_frame", title: "Çerçevelerim", worn: me.avatar_frame, items: FRAMES.filter((f) => wallet.data?.ownedFrames.includes(f.id)) },
    { field: "profile_badge", title: "Rozetlerim", worn: me.profile_badge, items: SHOP_BADGES.filter((b) => wallet.data?.ownedBadges?.includes(b.id)) },
    { field: "chat_bubble", title: "Sohbet balonlarım", worn: me.chat_bubble, items: CHAT_BUBBLES.filter((b) => wallet.data?.ownedBubbles?.includes(b.id)) },
    { field: "profile_decoration", title: "Dekorasyonlarım", worn: me.profile_decoration, items: DECORATIONS.filter((d) => wallet.data?.ownedDecorations?.includes(d.id)) },
  ];
  const empty = groups.every((g) => g.items.length === 0);
  return (
    <section aria-labelledby="satin-aldiklarim" className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 id="satin-aldiklarim" className="text-sm font-bold">Satın aldıklarım</h2>
        <Link to="/magaza" className="text-xs font-semibold text-primary">Markete git</Link>
      </div>
      {wallet.isPending ? (
        <p className="text-xs text-muted-foreground">Yükleniyor…</p>
      ) : wallet.isError ? (
        <p className="text-xs text-destructive">Satın aldıkların yüklenemedi.</p>
      ) : empty ? (
        <p className="text-xs text-muted-foreground">Henüz çerçeve, rozet, sohbet balonu veya dekorasyon almadın. Marketten aldıkların burada görünür.</p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">Takmak için dokun; takılı olana yeniden dokunursan çıkar.</p>
          {groups.filter((g) => g.items.length > 0).map((group) => (
            <div key={group.field} className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground">{group.title} · {group.items.length}</h3>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {group.items.map((item) => {
                  const on = group.worn === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={item.name}
                      aria-pressed={on}
                      disabled={wear.isPending}
                      onClick={() => wear.mutate({ field: group.field, id: on ? null : item.id })}
                      className={cn("min-w-0 rounded-lg border p-1 text-center disabled:opacity-50", on ? "border-primary bg-primary/10" : "border-border bg-card")}
                    >
                      <span style={MARKET_GRID} className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-md">
                        {group.field === "avatar_frame" ? <UserAvatar person={{ ...me, avatar_frame: item.id }} className="size-9 ring-0" /> : <img src={item.url} alt="" loading="lazy" className="size-4/5 object-contain" />}
                      </span>
                      <span className={cn("mt-1 block truncate text-[11px]", on ? "font-bold text-primary" : "text-muted-foreground")}>{on ? "Takılı" : item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
