import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dynamicGamesQuery, gameAccountsQuery, meQuery, saveGameAccounts, updateProfile } from "@/lib/data";
import { Label } from "@/components/ui/label";
import { gameAccountsQuery, meQuery, saveGameAccounts, updateProfile } from "@/lib/data";
import { GAMES, listedGames } from "@/lib/games";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/oyunlarim")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(gameAccountsQuery(me.id));
  },
  head: () => pageHead("Oyunlarım", "Oynadığın oyunları seç, oyun içi adını ve ID'ni yaz; profilinde görünsün."),
  component: MyGames,
});

type Account = { name: string; uid: string };

function MyGames() {
  const me = useMe();
  const client = useQueryClient();
  const dynamicGames = useQuery(dynamicGamesQuery);
  const allGames = Array.from(new Set([...GAMES, ...(dynamicGames.data ?? []).map((g) => g.label)]));
  const { data: saved } = useSuspenseQuery(gameAccountsQuery(me.id));
  const [selected, setSelected] = useState<string[]>(() => listedGames(me.favorite_games));
  const [accounts, setAccounts] = useState<Record<string, Account>>(() =>
    Object.fromEntries(saved.map((a) => [a.game, { name: a.game_name, uid: a.game_uid }])),
  );
  const save = useMutation({
    mutationFn: async () => {
      await updateProfile(me.id, { favorite_games: selected });
      await saveGameAccounts(
        me.id,
        selected
          .map((game) => ({ game, game_name: accounts[game]?.name.trim() ?? "", game_uid: accounts[game]?.uid.trim() ?? "" }))
          .filter((a) => a.game_name || a.game_uid),
      );
    },
    onSuccess: async () => {
      toast.success("Oyunların kaydedildi");
      await Promise.all(["me", "profile", "game-accounts"].map((key) => client.invalidateQueries({ queryKey: [key] })));
    },
    onError: (e) => toast.error(e.message),
  });
  const toggle = (game: string) => setSelected((list) => (list.includes(game) ? list.filter((g) => g !== game) : [...list, game]));
  const edit = (game: string, patch: Partial<Account>) =>
    setAccounts((all) => ({ ...all, [game]: { name: all[game]?.name ?? "", uid: all[game]?.uid ?? "", ...patch } }));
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
        {allGames.map((game) => {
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

      {selected.length > 0 ? (
        <section aria-labelledby="hesaplar-baslik" className="space-y-3">
          <div>
            <h2 id="hesaplar-baslik" className="text-lg font-bold">Oyun içi ad ve ID</h2>
            <p className="text-sm text-muted-foreground">Arkadaşların seni oyunda bulabilsin diye profilinde gösterilir. Boş bırakabilirsin.</p>
          </div>
          <ul className="space-y-3">
            {selected.map((game, index) => (
              <li key={game} className="rounded-xl border border-border bg-card p-4">
                <h3 className="font-semibold">{game}</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`game-name-${index}`}>Oyun içi ad</Label>
                    <Input id={`game-name-${index}`} maxLength={40} autoComplete="off" value={accounts[game]?.name ?? ""} onChange={(e) => edit(game, { name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`game-uid-${index}`}>Oyun ID</Label>
                    <Input id={`game-uid-${index}`} maxLength={60} autoComplete="off" value={accounts[game]?.uid ?? ""} onChange={(e) => edit(game, { uid: e.target.value })} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <Button disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? <Loader2 className="animate-spin" /> : null}Kaydet</Button>
    </div>
  );
}
