import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Radio, Loader2, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Room } from "livekit-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { STREAM_PLATFORMS, streamDestinationsSchema } from "@/lib/streaming";
import { joinLive, liveStatus, startLive, stopLive } from "@/lib/streaming.functions";

export const Route = createFileRoute("/_authenticated/canli-yayin")({
  head: () => pageHead("Çoklu Yayın", "Kamera veya ekranını YouTube, Twitch ve Facebook’a aynı anda yayınla."),
  component: StreamingPage,
});

function StreamingPage() {
  const getStatus = useServerFn(liveStatus);
  const join = useServerFn(joinLive);
  const start = useServerFn(startLive);
  const stop = useServerFn(stopLive);
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ["live-status"], queryFn: () => getStatus(), retry: false });
  const room = useRef<Room | null>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState<"camera" | "screen">("camera");
  const [ready, setReady] = useState(false);
  const [destinations, setDestinations] = useState<Record<string, string>>({});
  const [screenSupported, setScreenSupported] = useState(false);
  useEffect(() => setScreenSupported(!!navigator.mediaDevices?.getDisplayMedia), []);
  useEffect(() => () => { void room.current?.disconnect(); }, []);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["live-status"] });
  const prepare = useMutation({
    mutationFn: async () => {
      const { Room: LiveRoom, Track, RoomEvent } = await import("livekit-client");
      const connection = await join();
      const next = new LiveRoom();
      room.current = next;
      next.on(RoomEvent.Disconnected, () => { setReady(false); void refresh(); });
      try {
        await next.connect(connection.url, connection.token);
        if (source === "screen") await next.localParticipant.setScreenShareEnabled(true, { audio: true });
        else await next.localParticipant.setCameraEnabled(true);
        await next.localParticipant.setMicrophoneEnabled(true);
        const track = next.localParticipant.getTrackPublication(source === "screen" ? Track.Source.ScreenShare : Track.Source.Camera)?.videoTrack;
        if (track && preview.current) track.attach(preview.current);
        if (track) track.mediaStreamTrack.addEventListener("ended", () => { void stop().then(refresh).catch(() => toast.error("Yayını kapatmayı tekrar dene.")); void next.disconnect(); });
        setReady(true);
      } catch { await next.disconnect(); room.current = null; throw new Error("Görüntü veya mikrofon açılamadı. İzinleri ve bağlantını kontrol et."); }
    },
    onError: (e) => toast.error(e.message),
  });
  const broadcast = useMutation({
    mutationFn: () => {
      const parsed = streamDestinationsSchema.safeParse({ destinations: Object.values(destinations).map((s) => s.trim()).filter(Boolean) });
      if (!parsed.success) throw new Error("En az bir geçerli platform yayın adresi gir.");
      return start({ data: parsed.data });
    },
    onSuccess: async () => { setDestinations({}); toast.success("Yayın aktarımı başlatıldı; platform panelinden durumunu kontrol et."); await refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const finish = useMutation({
    mutationFn: async () => {
      await stop();
      await room.current?.disconnect();
      room.current = null;
      setReady(false);
      setDestinations({});
    },
    onSuccess: async () => { toast.success("Yayın kapatıldı"); await refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const busy = prepare.isPending || broadcast.isPending || finish.isPending;
  const active = status.data?.active === true;
  return <div className="mx-auto max-w-2xl space-y-5">
    <header className="flex items-center gap-3"><Radio className="size-9 shrink-0 text-primary" /><div><h1 className="text-2xl font-bold">Çoklu Yayın</h1><p className="text-sm text-muted-foreground">YouTube, Twitch ve Facebook’a aynı anda yayın aç.</p></div></header>
    <section className="panel space-y-3 p-4">
      <p role="status">{status.isPending ? "LiveKit bağlantısı kontrol ediliyor…" : status.data?.connected ? active ? "Yayın aktarımı açık" : "LiveKit bağlantısı hazır" : "LiveKit bağlantısı doğrulanamadı. Anahtarlarını kontrol et."}</p>
      <p className="text-xs text-muted-foreground">LiveKit kullanım kotası ve ücretleri uygulanır. Platformdaki canlı yayın yetkin açık olmalı. Telefonda kamera; oyun ekranı için destekleyen bilgisayar tarayıcısı kullan.</p>
      <p className="text-xs text-muted-foreground">Sayfadan çıkınca kamera ve mikrofon kapanır; bağlantı kesildiğinde aktarımın kapanması kısa süre alabilir. Çıkmadan önce Yayını bitir’e bas.</p>
    </section>
    <section className="panel space-y-4 p-4">
      <h2 className="font-bold">1. Görüntünü hazırla</h2>
      <div className="flex gap-2" role="group" aria-label="Yayın kaynağı"><Button variant={source === "camera" ? "default" : "secondary"} disabled={ready || busy || active} onClick={() => setSource("camera")}>Kamera</Button><Button variant={source === "screen" ? "default" : "secondary"} disabled={!screenSupported || ready || busy || active} onClick={() => setSource("screen")}>Oyun / ekran</Button></div>
      <video ref={preview} aria-label="Yayın önizlemesi" autoPlay muted playsInline className="aspect-video w-full rounded-lg bg-secondary" />
      <Button disabled={ready || busy || active || !status.data?.connected} onClick={() => prepare.mutate()}>{prepare.isPending ? <Loader2 className="animate-spin" /> : <Radio />}{ready ? "Görüntü hazır" : "Görüntüyü hazırla"}</Button>
    </section>
    <section className="panel space-y-4 p-4">
      <h2 className="font-bold">2. Yayın platformlarını seç</h2>
      <p className="text-sm text-muted-foreground">Platformun yayın panelindeki sunucu adresini ve yayın anahtarını birleştirerek tam yayın adresini gir. Boş bıraktığın platforma yayın yapılmaz. Adresler kaydedilmez; bu sayfa açıkken kullanılır.</p>
      {STREAM_PLATFORMS.map((p) => <div key={p.id} className="space-y-2"><Label htmlFor={`stream-${p.id}`}>{p.label} yayın adresi</Label><Input id={`stream-${p.id}`} type="password" autoComplete="off" value={destinations[p.id] ?? ""} disabled={active || busy} onChange={(e) => setDestinations((prev) => ({ ...prev, [p.id]: e.target.value }))} placeholder={`${p.id === "facebook" ? "rtmps" : "rtmp"}://${p.host}${p.path}…`} /></div>)}
      <div className="flex flex-wrap gap-2"><Button disabled={!ready || busy || active} onClick={() => broadcast.mutate()}>{broadcast.isPending ? <Loader2 className="animate-spin" /> : <Radio />}Yayını başlat</Button><Button variant="destructive" disabled={busy || (!ready && !active)} onClick={() => finish.mutate()}>{finish.isPending ? <Loader2 className="animate-spin" /> : <Square />}Yayını bitir</Button></div>
    </section>
  </div>;
}
