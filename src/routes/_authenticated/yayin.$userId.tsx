import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { UserAvatar } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { profileByIdQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { watchLive } from "@/lib/streaming.functions";

export const Route = createFileRoute("/_authenticated/yayin/$userId")({
  head: () => pageHead("Canlı yayın", "MarkChat’te canlı yayın izle."),
  component: WatchPage,
});

type Phase = "connecting" | "live" | "offline" | "error";

function WatchPage() {
  const { userId } = Route.useParams();
  const watch = useServerFn(watchLive);
  const owner = useQuery(profileByIdQuery(userId));
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>("connecting");
  const [title, setTitle] = useState("");
  const [muted, setMuted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const unmute = useRef<() => void>(() => undefined);

  useEffect(() => {
    let cancelled = false;
    let leave = () => undefined as void;
    setPhase("connecting");
    void (async () => {
      try {
        const access = await watch({ data: { userId } });
        if (cancelled) return;
        if (!access.live) { setPhase("offline"); return; }
        setTitle(access.title);
        const { Room, RoomEvent, Track } = await import("livekit-client");
        const room = new Room();
        const sounds: HTMLMediaElement[] = [];
        leave = () => { sounds.forEach((el) => el.remove()); void room.disconnect(); };
        unmute.current = () => { void room.startAudio().then(() => setMuted(false)).catch(() => undefined); };
        room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
          if (participant.identity !== userId) return;
          if (track.kind === Track.Kind.Video && video.current) { track.attach(video.current); setPhase("live"); }
          if (track.kind === Track.Kind.Audio) sounds.push(track.attach());
        });
        room.on(RoomEvent.AudioPlaybackStatusChanged, () => setMuted(!room.canPlaybackAudio));
        room.on(RoomEvent.ParticipantDisconnected, (participant) => { if (participant.identity === userId) setPhase("offline"); });
        room.on(RoomEvent.Disconnected, () => { if (!cancelled) setPhase("offline"); });
        await room.connect(access.url, access.token);
        if (cancelled) leave();
      } catch { if (!cancelled) setPhase("error"); }
    })();
    return () => { cancelled = true; leave(); };
  }, [userId, watch, attempt]);

  const person = owner.data;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="sr-only">Canlı yayın</h1>
      <div className="relative overflow-hidden rounded-lg bg-black">
        <video ref={video} aria-label="Canlı yayın görüntüsü" autoPlay playsInline className="aspect-video w-full" />
        {phase === "live" ? <span className="absolute left-3 top-3 rounded bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">CANLI</span> : null}
        {phase !== "live" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-white" role="status">
            <p>{phase === "connecting" ? "Yayına bağlanılıyor…" : phase === "offline" ? "Bu yayın şu anda açık değil." : "Yayına bağlanılamadı."}</p>
            {phase !== "connecting" ? <Button size="sm" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>Tekrar dene</Button> : null}
          </div>
        ) : null}
        {phase === "live" && muted ? <Button size="sm" className="absolute bottom-3 right-3" onClick={() => unmute.current()}><Volume2 />Sesi aç</Button> : null}
      </div>
      <section className="panel flex items-center gap-3 p-4">
        {person ? (
          <>
            <UserAvatar person={person} className="size-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{title || `${person.display_name || person.username} yayında`}</p>
              <Link to="/u/$username" params={{ username: person.username }} search={{ tab: undefined }} className="block truncate text-sm text-muted-foreground hover:text-primary">@{person.username}</Link>
            </div>
          </>
        ) : <p className="text-sm text-muted-foreground">{owner.isPending ? "Yükleniyor…" : "Oyuncu bulunamadı."}</p>}
      </section>
    </div>
  );
}
