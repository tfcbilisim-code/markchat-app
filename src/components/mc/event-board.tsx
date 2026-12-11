import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock, Plus, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createEvent, deleteEvent, eventsQuery, setEventJoined, type EventKind } from "@/lib/data";

import { GameSelect } from "./game-picker";
import { SidebarIcon } from "./sidebar-icon";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

const COPY = {
  tournament: { title: "Turnuvalar", one: "turnuva", icon: "menu-tournament", empty: "Henüz turnuva yok. İlk turnuvayı sen düzenle.", intro: "Oyuncuların düzenlediği turnuvalara katıl ya da kendi turnuvanı aç." },
  event: { title: "Etkinlikler", one: "etkinlik", icon: "menu-trophy", empty: "Henüz etkinlik yok. İlk etkinliği sen oluştur.", intro: "Oyun geceleri ve buluşmalar: katıl ya da kendi etkinliğini oluştur." },
} as const;

const dateFormat = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" });

export function EventBoard({ kind }: { kind: EventKind }) {
  const me = useMe();
  const client = useQueryClient();
  const copy = COPY[kind];
  const { data: events } = useSuspenseQuery(eventsQuery(me.id, kind));
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [game, setGame] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [maxPlayers, setMaxPlayers] = useState("");
  const refresh = () => client.invalidateQueries({ queryKey: ["events", kind] });
  const onError = (e: Error) => toast.error(e.message);

  const create = useMutation({
    mutationFn: () => {
      const when = new Date(startsAt);
      if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) throw new Error("Gelecekte bir başlangıç zamanı seç");
      const max = maxPlayers.trim() ? Number(maxPlayers) : null;
      if (max !== null && (!Number.isInteger(max) || max < 2 || max > 1000)) throw new Error("Kontenjan 2 ile 1000 arasında olmalı");
      return createEvent(me.id, kind, { title: title.trim(), description: description.trim(), game: game || null, starts_at: when.toISOString(), max_players: max });
    },
    onSuccess: async () => {
      setCreating(false); setTitle(""); setDescription(""); setGame(""); setStartsAt(""); setMaxPlayers("");
      toast.success(kind === "tournament" ? "Turnuva oluşturuldu" : "Etkinlik oluşturuldu");
      await refresh();
    },
    onError,
  });
  const join = useMutation({ mutationFn: (v: { id: string; join: boolean }) => setEventJoined(me.id, v.id, v.join), onSuccess: refresh, onError });
  const remove = useMutation({ mutationFn: deleteEvent, onSuccess: refresh, onError });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SidebarIcon name={copy.icon} className="size-10" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">{copy.title}</h1>
            <p className="text-sm text-muted-foreground">{copy.intro}</p>
          </div>
        </div>
        <Button onClick={() => setCreating(!creating)}><Plus />Oluştur</Button>
      </header>

      {creating ? (
        <form className="panel space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <h2 className="font-bold">Yeni {copy.one}</h2>
          <div className="space-y-2"><Label htmlFor="event-title">Başlık</Label><Input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} minLength={3} maxLength={80} required /></div>
          <div className="space-y-2"><Label htmlFor="event-description">Açıklama</Label><Textarea id="event-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} /></div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2"><Label htmlFor="event-game">Oyun</Label><GameSelect id="event-game" value={game} onChange={setGame} className="w-full" /></div>
            <div className="space-y-2"><Label htmlFor="event-start">Başlangıç</Label><Input id="event-start" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="event-max">Kontenjan (isteğe bağlı)</Label><Input id="event-max" type="number" inputMode="numeric" min={2} max={1000} value={maxPlayers} onChange={(e) => setMaxPlayers(e.target.value)} /></div>
          </div>
          <Button type="submit" disabled={create.isPending || title.trim().length < 3 || !startsAt}>Yayınla</Button>
        </form>
      ) : null}

      {events.length === 0 ? (
        <p className="panel px-6 py-12 text-center text-muted-foreground">{copy.empty}</p>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => {
            const full = ev.max_players !== null && ev.count >= ev.max_players;
            const started = new Date(ev.starts_at).getTime() < Date.now();
            return (
              <article key={ev.id} className="panel space-y-3 p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-bold">{ev.title}</h2>
                    {ev.game ? <p className="text-xs font-semibold text-primary">{ev.game}</p> : null}
                  </div>
                  {ev.owner.id === me.id ? (
                    <Button variant="ghost" size="icon" aria-label={`${ev.title} sil`} disabled={remove.isPending} onClick={() => remove.mutate(ev.id)}><Trash2 /></Button>
                  ) : null}
                </div>
                {ev.description ? <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{ev.description}</p> : null}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <span className="flex items-center gap-1.5"><CalendarClock className="size-4 text-primary" />{dateFormat.format(new Date(ev.starts_at))}{started ? " · başladı" : ""}</span>
                  <span className="flex items-center gap-1.5"><Users className="size-4 text-primary" />{ev.count}{ev.max_players !== null ? ` / ${ev.max_players}` : ""} katılımcı</span>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <Link to="/u/$username" params={{ username: ev.owner.username }} className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                    <UserAvatar person={ev.owner} className="size-7 text-[10px]" />
                    <span className="truncate">{ev.owner.display_name || ev.owner.username}</span>
                  </Link>
                  {ev.joined ? (
                    <Button variant="secondary" disabled={join.isPending} onClick={() => join.mutate({ id: ev.id, join: false })}>Ayrıl</Button>
                  ) : (
                    <Button disabled={join.isPending || full} onClick={() => join.mutate({ id: ev.id, join: true })}>{full ? "Dolu" : "Katıl"}</Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
