import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Copy, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { claimReferral, meQuery, referralsQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { inviteLink } from "@/lib/invites";

export const Route = createFileRoute("/_authenticated/davet")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(referralsQuery(me.id));
  },
  head: () => pageHead("Arkadaşlarını Davet Et", "Arkadaşlarını MarkChat'e davet et, ikiniz de jeton kazanın."),
  component: Invite,
});

function Invite() {
  const me = useMe();
  const client = useQueryClient();
  const { data } = useSuspenseQuery(referralsQuery(me.id));
  const [code, setCode] = useState("");
  const link = inviteLink(window.location.origin, me.username);
  const claim = useMutation({
    mutationFn: () => claimReferral(code),
    onSuccess: async () => {
      setCode("");
      toast.success("Davet ödülün hesabına eklendi");
      await Promise.all([client.invalidateQueries({ queryKey: ["wallet"] }), client.invalidateQueries({ queryKey: ["referrals"] })]);
    },
    onError: (e) => toast.error(e.message),
  });
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Davet bağlantısı kopyalandı");
    } catch {
      toast.error("Kopyalanamadı; bağlantıyı elle seçip kopyala");
    }
  }
  const canShare = typeof navigator.share === "function";
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex items-center gap-3">
        <SidebarIcon name="menu-invite" className="size-10" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Arkadaşlarını Davet Et</h1>
          <p className="text-sm text-muted-foreground">Bağlantınla katılan her arkadaşın için ikiniz de 100 jeton kazanırsınız.</p>
        </div>
      </header>
      <section className="panel space-y-3 p-5">
        <Label htmlFor="invite-link">Davet bağlantın</Label>
        <Input id="invite-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void copy()}><Copy />Kopyala</Button>
          {canShare ? <Button variant="secondary" onClick={() => void navigator.share({ title: "MarkChat", text: "MarkChat'e katıl, birlikte oynayalım!", url: link }).catch(() => undefined)}><Share2 />Paylaş</Button> : null}
        </div>
        <p className="text-xs text-muted-foreground">Davet kodun: <strong className="text-foreground">{me.username}</strong></p>
      </section>
      <dl className="grid grid-cols-2 gap-3">
        <div className="panel p-4"><dt className="text-xs text-muted-foreground">Davet ettiğin oyuncu</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{data.invited.length}</dd></div>
        <div className="panel p-4"><dt className="text-xs text-muted-foreground">Kazandığın jeton</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{data.reward}</dd></div>
      </dl>
      {data.usedCode ? null : (
        <form className="panel space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); if (code.trim()) claim.mutate(); }}>
          <Label htmlFor="invite-code">Seni biri mi davet etti?</Label>
          <p className="text-xs text-muted-foreground">Hesabını açtıktan sonraki ilk 7 gün içinde arkadaşının davet kodunu bir kez girebilirsin.</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input id="invite-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="arkadaşının kullanıcı adı" maxLength={21} autoCapitalize="none" />
            <Button type="submit" disabled={claim.isPending || !code.trim()}>Kullan</Button>
          </div>
        </form>
      )}
      <section aria-label="Davet ettiklerin" className="space-y-3">
        <h2 className="font-bold">Davet ettiklerin</h2>
        {data.invited.length === 0 ? (
          <p className="panel px-6 py-10 text-center text-sm text-muted-foreground">Henüz kimse davetinle katılmadı.</p>
        ) : (
          <ul className="panel divide-y divide-border">
            {data.invited.map((row) => (
              <li key={row.person.id}>
                <Link to="/u/$username" params={{ username: row.person.username }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-accent/40">
                  <UserAvatar person={row.person} className="size-9" />
                  <span className="min-w-0 truncate font-semibold">{row.person.display_name || row.person.username}</span>
                  <span className="text-sm font-bold text-primary">+{row.reward} jeton</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
