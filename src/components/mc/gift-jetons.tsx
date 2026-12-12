import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { giftJetons, walletQuery } from "@/lib/data";
import { giftProblem } from "@/lib/gifts";

import { useMe } from "./use-me";

type Recipient = { id: string; username: string; display_name: string };

export function GiftJetons({ recipient, mutual, compact = false }: { recipient: Recipient; mutual: boolean; compact?: boolean }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("50");
  const wallet = useQuery({ ...walletQuery(me.id), enabled: open });
  const balance = Math.max(0, wallet.data?.balance ?? 0);
  const amount = Number(text);
  const problem = wallet.data ? giftProblem(amount, balance, mutual) : null;
  const name = recipient.display_name || recipient.username;
  const send = useMutation({
    mutationFn: () => giftJetons(recipient.id, amount),
    onSuccess: async () => {
      toast.success(`${name} oyuncusuna ${amount} jeton gönderdin`);
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Jeton gönderilemedi"),
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {compact ? (
          <Button variant="secondary" size="icon" aria-label="Jeton hediye et" className="size-12 rounded-xl [&_svg]:size-6"><Gift /></Button>
        ) : (
          <Button variant="secondary"><Gift />Jeton hediye et</Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{name} oyuncusuna jeton hediye et</DialogTitle>
          <DialogDescription>Bakiyen: {wallet.data ? `${balance.toLocaleString("tr-TR")} jeton` : "yükleniyor…"}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (wallet.data && !problem) send.mutate();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="gift-amount">Jeton miktarı</Label>
            <Input id="gift-amount" type="number" inputMode="numeric" min={1} step={1} value={text} onChange={(e) => setText(e.target.value)} disabled={!mutual} />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Hazır miktarlar">
            {[10, 50, 100, 500].map((n) => (
              <Button key={n} type="button" size="sm" variant={amount === n ? "default" : "secondary"} disabled={!mutual} onClick={() => setText(String(n))}>{n}</Button>
            ))}
          </div>
          {problem ? <p role="alert" className="text-sm text-muted-foreground">{problem}</p> : null}
          <Button type="submit" className="w-full font-bold" disabled={!wallet.data || Boolean(problem) || send.isPending}>
            {send.isPending ? <Loader2 className="animate-spin" /> : <Gift />}Gönder
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
