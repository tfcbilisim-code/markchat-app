import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { updateProfile } from "@/lib/data";
import { GAMES } from "@/lib/games";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/oyunlarim")({
  head: () => pageHead("Oyunlarım", "Oynadığın oyunları seç; profilinde görünsün."),
  component: MyGames,
});

function MyGames() {
  const me = useMe();
  const client = useQueryClient();
  const [selected, setSelected] = useState<string[]>(me.favorite_games);
  const changed = selected.length !== me.favorite_games.length || selected.some((g) => !me.favorite_games.includes(g));
  const save = useMutation({
    mutationFn: () => updateProfile(me.id, { favorite_games: selected }),
    onSuccess: async () => {
      toast.success("Oyunların kaydedildi");
      await Promise.all([client.invalidateQueries({ queryKey: ["me"] }), client.invalidateQueries({ queryKey: ["profile"] })]);
    },
    onError: (e) => toast.error(e.message),
  });
  const toggle = (game: string) => setSelected((list) => (list.includes(game) ? list.filter((g) => g !== game) : [...list, game]));
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex items-center gap-3">
        <SidebarIcon name="menu-gamepad" className="size-10" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Oyunlarım</h1>
          <p className="text-sm text-muted-foreground">{selected.length} oyun seçili · profilinde görünür.</p>
        </div>
      </header>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {GAMES.map((game) => {
          const on = selected.includes(game);
          return (
            <li key={game}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(game)}
                className={cn("flex h-14 w-full items-center justify-between gap-2 rounded-lg border px-3 text-left text-sm font-semibold", on ? "border-primary bg-primary/15 text-foreground" : "border-border bg-card text-muted-foreground")}
              >
                <span className="min-w-0 truncate">{game}</span>
                {on ? <Check className="size-4 shrink-0 text-primary" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <Button disabled={!changed || save.isPending} onClick={() => save.mutate()}>Kaydet</Button>
    </div>
  );
}
