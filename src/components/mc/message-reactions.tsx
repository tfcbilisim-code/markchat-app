import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { SmilePlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toggleReaction } from "@/lib/data";
import { REACTIONS, reactionSummary, type Reaction, type ReactionRow, type ReactionScope } from "@/lib/reactions";
import { cn } from "@/lib/utils";

import { useMe } from "./use-me";

/** The reactions under one message: counted chips (tap to add or take back your own) and a button to pick a new one. */
export function MessageReactions({ scope, messageId, rows, refreshKey, className }: { scope: ReactionScope; messageId: string; rows: readonly ReactionRow[]; refreshKey: QueryKey; className?: string }) {
  const me = useMe();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const summary = reactionSummary(rows, me.id);
  const toggle = useMutation({
    mutationFn: (emoji: Reaction) => toggleReaction(scope, messageId, me.id, emoji, !rows.some((r) => r.emoji === emoji && r.user_id === me.id)),
    onSuccess: () => client.invalidateQueries({ queryKey: refreshKey }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "İfade eklenemedi"),
  });
  return (
    <div className={cn("mt-1 flex flex-wrap items-center gap-1", className)} data-testid="message-reactions">
      {summary.map((r) => (
        <button key={r.emoji} type="button" aria-pressed={r.mine} aria-label={`${r.emoji} ifadesi, ${r.count} kişi`} disabled={toggle.isPending} onClick={() => toggle.mutate(r.emoji)}
          className={cn("inline-flex h-6 items-center gap-1 rounded-full border px-1.5 text-xs font-bold", r.mine ? "border-primary bg-primary/20 text-foreground" : "border-border bg-card text-muted-foreground")}>
          <span aria-hidden="true">{r.emoji}</span>{r.count}
        </button>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" aria-label="İfade ekle" className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"><SmilePlus className="size-4" aria-hidden="true" /></button>
        </PopoverTrigger>
        <PopoverContent side="top" className="flex w-auto gap-1 rounded-full p-1.5">
          {REACTIONS.map((emoji) => (
            <button key={emoji} type="button" aria-label={`${emoji} ifadesini bırak`} disabled={toggle.isPending} onClick={() => { setOpen(false); toggle.mutate(emoji); }} className="size-9 rounded-full text-xl hover:bg-secondary">{emoji}</button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}
