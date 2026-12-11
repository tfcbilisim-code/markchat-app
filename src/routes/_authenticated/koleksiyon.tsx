import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import { meQuery, walletQuery } from "@/lib/data";
import { FRAMES } from "@/lib/frames";
import { pageHead } from "@/lib/head";
import { PETS } from "@/lib/pets";
import { DECORATIONS } from "@/lib/decorations";

export const Route = createFileRoute("/_authenticated/koleksiyon")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(walletQuery(me.id));
  },
  head: () => pageHead("Koleksiyonum", "Sahip olduğun profil çerçeveleri, petler ve dekorasyonlar."),
  component: Collection,
});

function Collection() {
  const me = useMe();
  const { data: wallet } = useSuspenseQuery(walletQuery(me.id));
  const frames = FRAMES.filter((f) => wallet.ownedFrames.includes(f.id));
  const pets = PETS.filter((p) => (wallet.ownedPets ?? []).includes(p.id));
  const decorations = DECORATIONS.filter((d) => (wallet.ownedDecorations ?? []).includes(d.id));
  const empty = frames.length === 0 && pets.length === 0 && decorations.length === 0;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SidebarIcon name="menu-nft" className="size-10" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">Koleksiyonum</h1>
            <p className="text-sm text-muted-foreground">{frames.length} çerçeve · {pets.length} pet · {decorations.length} dekorasyon</p>
          </div>
        </div>
        <Button asChild><Link to="/magaza">Market</Link></Button>
      </header>
      {empty ? <p className="panel px-6 py-12 text-center text-muted-foreground">Koleksiyonun boş. Marketten jetonla çerçeve, pet ve dekorasyon alabilirsin.</p> : null}
      {frames.length > 0 ? (
        <section aria-label="Çerçevelerim" className="space-y-3">
          <h2 className="font-bold">Çerçeveler</h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {frames.map((f) => (
              <li key={f.id} className="panel flex flex-col items-center gap-2 p-3 text-center">
                <img src={f.url} alt="" loading="lazy" className="size-20 object-contain" />
                <span className="text-xs font-semibold">{f.name}</span>
                {me.avatar_frame === f.id ? <span className="text-[11px] font-bold text-primary">Takılı</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {pets.length > 0 ? (
        <section aria-label="Petlerim" className="space-y-3">
          <h2 className="font-bold">Petler</h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {pets.map((p) => (
              <li key={p.id} className="panel flex flex-col items-center gap-2 p-3 text-center">
                <img src={p.url} alt="" loading="lazy" className="size-20 object-contain" />
                <span className="text-xs font-semibold">{p.name}</span>
                {me.profile_pet === p.id ? <span className="text-[11px] font-bold text-primary">Takılı</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {decorations.length > 0 ? (
        <section aria-label="Dekorasyonlarım" className="space-y-3">
          <h2 className="font-bold">Profil dekorasyonları</h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {decorations.map((d) => (
              <li key={d.id} className="panel flex flex-col items-center gap-2 p-3 text-center">
                <img src={d.url} alt="" loading="lazy" className="size-20 object-contain" />
                <span className="text-xs font-semibold">{d.name}</span>
                {me.profile_decoration === d.id ? <span className="text-[11px] font-bold text-primary">Takılı</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
