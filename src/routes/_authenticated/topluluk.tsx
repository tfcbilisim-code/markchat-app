import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Loader2, Plus, Search, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { MediaImage } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { communitiesQuery, createCommunity, joinCommunity, meQuery, uploadImage } from "@/lib/data";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/topluluk")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    await context.queryClient.ensureQueryData(communitiesQuery(me.id, ""));
  },
  head: () => pageHead("Topluluklar", "Oyuncu topluluklarını keşfet, kanallı sunucunu kur ve birlikte sohbet et."),
  component: Communities,
});

function Communities() {
  const me = useMe();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [mine, setMine] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<"group" | "community">("community");
  const [logo, setLogo] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const { data: rooms } = useSuspenseQuery(communitiesQuery(me.id, search));
  const create = useMutation({
    mutationFn: async () => {
      const [logoPath, bannerPath] = await Promise.all([logo ? uploadImage(me.id, logo) : null, banner ? uploadImage(me.id, banner) : null]);
      return createCommunity(me.id, { name: name.trim(), description: description.trim(), kind, logoPath, bannerPath });
    },
    onSuccess: async (id) => {
      await client.invalidateQueries({ queryKey: ["communities"] });
      await navigate({ to: "/topluluklar/$communityId", params: { communityId: id } });
    },
    onError: (e) => toast.error(e.message),
  });
  const join = useMutation({
    mutationFn: (id: string) => joinCommunity(me.id, id, true),
    onSuccess: () => client.invalidateQueries({ queryKey: ["communities"] }),
    onError: (e) => toast.error(e.message),
  });
  const visible = mine ? rooms.filter((r) => r.joined) : rooms;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate text-2xl font-bold">Topluluklar</h1>
        <Button onClick={() => setCreating(!creating)}><Plus />Oluştur</Button>
      </header>
      {creating ? (
        <form
          className="space-y-4 border-y border-border py-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length >= 2) create.mutate();
          }}
        >
          <h2 className="font-bold">Yeni {kind === "group" ? "grup" : "topluluk"}</h2>
          <div className="flex gap-2">
            <Button type="button" variant={kind === "community" ? "secondary" : "ghost"} onClick={() => setKind("community")}>Topluluk</Button>
            <Button type="button" variant={kind === "group" ? "secondary" : "ghost"} onClick={() => setKind("group")}>Grup</Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="community-name">Ad</Label>
            <Input id="community-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} minLength={2} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="community-description">Açıklama</Label>
            <Textarea id="community-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="community-logo">Logo</Label>
              <Input id="community-logo" type="file" accept="image/*" onChange={(e) => setLogo(e.target.files?.[0] ?? null)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="community-banner">Banner</Label>
              <Input id="community-banner" type="file" accept="image/*" onChange={(e) => setBanner(e.target.files?.[0] ?? null)} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Topluluğun “genel” kanalıyla açılır; sonra istediğin kadar kanal ekleyebilirsin.</p>
          <Button disabled={create.isPending || name.trim().length < 2} type="submit">
            {create.isPending ? <Loader2 className="animate-spin" /> : null}Oluştur ve katıl
          </Button>
        </form>
      ) : null}
      <div className="relative">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <Input aria-label="Topluluk ara" placeholder="Topluluk veya grup ara…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button variant={mine ? "ghost" : "secondary"} onClick={() => setMine(false)}>Keşfet</Button>
        <Button variant={mine ? "secondary" : "ghost"} onClick={() => setMine(true)}>Katıldıklarım</Button>
      </div>
      {visible.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">Henüz topluluk yok.</p>
      ) : (
        <div className="space-y-3">
          {visible.map((r) => (
            <article key={r.id} className="overflow-hidden rounded-xl border border-border bg-card">
              {r.banner_path ? <MediaImage path={r.banner_path} alt="" className="h-20 w-full object-cover" /> : null}
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                {r.logo_path ? (
                  <MediaImage path={r.logo_path} alt={`${r.name} logosu`} className="size-12 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary"><Users className="size-6" /></span>
                )}
                <div className="min-w-0">
                  <h2 className="truncate font-bold">{r.name}</h2>
                  <p className="text-xs text-primary">{r.kind === "group" ? "Grup" : "Topluluk"}</p>
                  {r.description ? <p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">{r.description}</p> : null}
                </div>
                <div className="col-span-2 sm:col-span-1">
                  {r.joined ? (
                    <Button asChild variant="secondary" className="w-full">
                      <Link to="/topluluklar/$communityId" params={{ communityId: r.id }}>Aç<ArrowRight /></Link>
                    </Button>
                  ) : (
                    <Button className="w-full" disabled={join.isPending} onClick={() => join.mutate(r.id)}>Katıl</Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
