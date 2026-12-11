import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { couponRedemptionsQuery, meQuery, redeemCoupon } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/kuponlar")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(couponRedemptionsQuery(me.id));
  },
  head: () => pageHead("Kuponlarım", "Kupon kodunu gir, jeton kazan."),
  component: Coupons,
});

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" });

function Coupons() {
  const me = useMe();
  const client = useQueryClient();
  const { data: used } = useSuspenseQuery(couponRedemptionsQuery(me.id));
  const [code, setCode] = useState("");
  const redeem = useMutation({
    mutationFn: () => redeemCoupon(code),
    onSuccess: async (balance) => {
      setCode("");
      toast.success(`Kupon kullanıldı · yeni bakiye ${balance.toLocaleString("tr-TR")} jeton`);
      await Promise.all([client.invalidateQueries({ queryKey: ["wallet"] }), client.invalidateQueries({ queryKey: ["coupon-redemptions"] })]);
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex items-center gap-3">
        <SidebarIcon name="menu-coupon" className="size-10" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Kuponlarım</h1>
          <p className="text-sm text-muted-foreground">Elindeki kupon kodunu gir, jetonların hesabına eklensin.</p>
        </div>
      </header>
      <form className="panel space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); if (code.trim()) redeem.mutate(); }}>
        <Label htmlFor="coupon-code">Kupon kodu</Label>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input id="coupon-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={40} autoCapitalize="characters" autoComplete="off" />
          <Button type="submit" disabled={redeem.isPending || !code.trim()}>Kullan</Button>
        </div>
      </form>
      <section aria-label="Kullandığın kuponlar" className="space-y-3">
        <h2 className="font-bold">Kullandığın kuponlar</h2>
        {used.length === 0 ? (
          <p className="panel px-6 py-10 text-center text-sm text-muted-foreground">Henüz kupon kullanmadın.</p>
        ) : (
          <ul className="panel divide-y divide-border">
            {used.map((row) => (
              <li key={row.code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                <span className="min-w-0"><span className="block truncate font-semibold">{row.code}</span><span className="block text-xs text-muted-foreground">{dateFormat.format(new Date(row.created_at))}</span></span>
                <span className="text-sm font-bold text-primary">+{row.jetons} jeton</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
