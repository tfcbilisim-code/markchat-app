import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Radio, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Room } from "livekit-client";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { startCompositor } from "@/lib/stream-canvas";
import { DEFAULT_OVERLAY, OVERLAY_COLORS, OVERLAY_FONTS, OVERLAY_MAX, OVERLAY_POSITIONS, OVERLAY_SIZES, type Overlay } from "@/lib/stream-overlay";
import { STREAM_PLATFORMS, STREAM_TITLE_MAX, streamDestinationsSchema } from "@/lib/streaming";
import { joinLive, liveStatus, startLive, stopLive } from "@/lib/streaming.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/canli-yayin")({
  head: () => pageHead("Çoklu Yayın", "Kamera veya ekranını YouTube, Twitch, Facebook ve TikTok’a aynı anda yayınla."),
  component: StreamingPage,
});

function Swatches({ label, value, options, onChange, none }: { label: string; value: string; options: readonly string[]; onChange: (v: string) => void; none?: boolean }) {
  const custom = value !== "none" && !options.includes(value);
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
        {none ? <Button type="button" size="sm" variant={value === "none" ? "default" : "secondary"} aria-pressed={value === "none"} onClick={() => onChange("none")}>Yok</Button> : null}
        {options.map((c) => (
          <button key={c} type="button" aria-label={`${label}: ${c}`} aria-pressed={value === c} onClick={() => onChange(c)}
            className={cn("size-8 rounded-full border border-border", value === c && "ring-3 ring-primary ring-offset-2 ring-offset-background")} style={{ backgroundColor: c }} />
        ))}
        <label className={cn("relative flex h-8 items-center rounded-full border border-border px-3 text-xs", custom && "ring-3 ring-primary")}>
          Özel renk
          <input type="color" aria-label={`${label}: özel renk`} className="absolute inset-0 cursor-pointer opacity-0" value={custom ? value : "#ff7a1a"} onChange={(e) => onChange(e.target.value)} />
        </label>
      </div>
    </div>
  );
}

function StreamingPage() {
  const getStatus = useServerFn(liveStatus);
  const join = useServerFn(joinLive);
  const start = useServerFn(startLive);
  const stop = useServerFn(stopLive);
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ["live-status"], queryFn: () => getStatus(), retry: false });
  const room = useRef<Room | null>(null);
  const compositor = useRef<ReturnType<typeof startCompositor> | null>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const [source, setSource] = useState<"camera" | "screen">("camera");
  const [ready, setReady] = useState(false);
  const [title, setTitle] = useState("");
  const [destinations, setDestinations] = useState<Record<string, string>>({});
  const [overlay, setOverlay] = useState<Overlay>(DEFAULT_OVERLAY);
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  const [screenSupported, setScreenSupported] = useState(false);
  useEffect(() => setScreenSupported(!!navigator.mediaDevices?.getDisplayMedia), []);
  const release = () => {
    compositor.current?.stop(); compositor.current = null;
    void room.current?.disconnect(); room.current = null;
    if (preview.current) preview.current.srcObject = null;
  };
  useEffect(() => release, []);
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ["live-status"] }), queryClient.invalidateQueries({ queryKey: ["live-streams"] })]);
  const prepare = useMutation({
    mutationFn: async () => {
      let media: MediaStream;
      try {
        media = source === "screen"
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
      } catch { throw new Error("Görüntü açılamadı. Kamera veya ekran paylaşımı iznini kontrol et."); }
      const mixed = startCompositor(media, () => overlayRef.current);
      compositor.current = mixed;
      try {
        const { Room: LiveRoom, Track, RoomEvent } = await import("livekit-client");
        const connection = await join();
        const next = new LiveRoom();
        room.current = next;
        next.on(RoomEvent.Disconnected, () => { setReady(false); compositor.current?.stop(); compositor.current = null; void refresh(); });
        await next.connect(connection.url, connection.token);
        const picture = mixed.stream.getVideoTracks()[0];
        if (!picture) throw new Error("no video");
        await next.localParticipant.publishTrack(picture, { source: Track.Source.Camera, name: "yayin", simulcast: false });
        const gameSound = media.getAudioTracks()[0];
        if (gameSound) await next.localParticipant.publishTrack(gameSound, { source: Track.Source.ScreenShareAudio, name: "oyun-sesi" });
        await next.localParticipant.setMicrophoneEnabled(true);
        if (preview.current) preview.current.srcObject = mixed.stream;
        media.getVideoTracks()[0]?.addEventListener("ended", () => { void stop().then(refresh).catch(() => toast.error("Yayını kapatmayı tekrar dene.")); release(); setReady(false); });
        setReady(true);
      } catch { release(); throw new Error("Görüntü veya mikrofon açılamadı. İzinleri ve bağlantını kontrol et."); }
    },
    onError: (e) => toast.error(e.message),
  });
  const broadcast = useMutation({
    mutationFn: () => {
      const parsed = streamDestinationsSchema.safeParse({ title, destinations: Object.values(destinations).map((s) => s.trim()).filter(Boolean) });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Platform yayın adreslerini kontrol et.");
      return start({ data: parsed.data });
    },
    onSuccess: async () => { setDestinations({}); toast.success("Çoklu yayın başladı; MarkChat’te de görünür. Platform panelinden durumunu kontrol et."); await refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const finish = useMutation({
    mutationFn: async () => { await stop(); release(); setReady(false); setDestinations({}); },
    onSuccess: async () => { toast.success("Yayın kapatıldı"); await refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const busy = prepare.isPending || broadcast.isPending || finish.isPending;
  const active = status.data?.active === true;
  const patch = (next: Partial<Overlay>) => setOverlay((prev) => ({ ...prev, ...next }));
  return <div className="mx-auto max-w-2xl space-y-5">
    <header className="flex items-center gap-3"><SidebarIcon name="menu-multistream" className="size-12" /><div className="min-w-0"><h1 className="text-2xl font-bold">Çoklu Yayın</h1><p className="text-sm text-muted-foreground">YouTube, Twitch, Facebook ve TikTok’a aynı anda yayın aç; yayının MarkChat ana ekranında da görünür.</p></div></header>
    <section className="panel space-y-3 p-4">
      <p role="status">{status.isPending ? "LiveKit bağlantısı kontrol ediliyor…" : status.data?.connected ? active ? "Yayının açık" : "LiveKit bağlantısı hazır" : "LiveKit bağlantısı doğrulanamadı. Anahtarlarını kontrol et."}</p>
      <p className="text-xs text-muted-foreground">LiveKit kullanım kotası ve ücretleri uygulanır; MarkChat’ten izleyenler de bu kotadan sayılır. Platformdaki canlı yayın yetkin açık olmalı. Telefonda kamera; oyun ekranı için destekleyen bilgisayar tarayıcısı kullan.</p>
      <p className="text-xs text-muted-foreground">Sayfadan çıkınca kamera ve mikrofon kapanır; bağlantı kesildiğinde aktarımın kapanması kısa süre alabilir. Çıkmadan önce Yayını bitir’e bas.</p>
    </section>
    <section className="panel space-y-4 p-4">
      <h2 className="font-bold">1. Görüntünü hazırla</h2>
      <div className="flex gap-2" role="group" aria-label="Yayın kaynağı"><Button variant={source === "camera" ? "default" : "secondary"} disabled={ready || busy || active} onClick={() => setSource("camera")}>Kamera</Button><Button variant={source === "screen" ? "default" : "secondary"} disabled={!screenSupported || ready || busy || active} onClick={() => setSource("screen")}>Oyun / ekran</Button></div>
      <video ref={preview} aria-label="Yayın önizlemesi" autoPlay muted playsInline className="aspect-video w-full rounded-lg bg-secondary" />
      <Button disabled={ready || busy || active || !status.data?.connected} onClick={() => prepare.mutate()}>{prepare.isPending ? <Loader2 className="animate-spin" /> : <Radio />}{ready ? "Görüntü hazır" : "Görüntüyü hazırla"}</Button>
    </section>
    <section className="panel space-y-4 p-4">
      <h2 className="font-bold">2. Yayının üstüne yazı yaz</h2>
      <p className="text-sm text-muted-foreground">Yazı görüntünün içine işlenir; bütün platformlarda ve MarkChat’te görünür. Yayın sırasında da değiştirebilirsin, boş bırakırsan yazı çıkmaz.</p>
      <div className="space-y-2"><Label htmlFor="overlay-text">Yazı</Label><Input id="overlay-text" value={overlay.text} maxLength={OVERLAY_MAX} placeholder="Oyuna gelecek gelsin" onChange={(e) => patch({ text: e.target.value })} /><p className="text-xs text-muted-foreground">{overlay.text.length} / {OVERLAY_MAX}</p></div>
      <div className="space-y-2"><p className="text-sm font-medium">Yazı tipi</p><div className="flex flex-wrap gap-2" role="group" aria-label="Yazı tipi">{OVERLAY_FONTS.map((f) => <Button key={f.id} type="button" size="sm" variant={overlay.font === f.id ? "default" : "secondary"} aria-pressed={overlay.font === f.id} style={{ fontFamily: f.css }} onClick={() => patch({ font: f.id })}>{f.label}</Button>)}</div></div>
      <Swatches label="Yazı rengi" value={overlay.color} options={OVERLAY_COLORS} onChange={(color) => patch({ color })} />
      <Swatches label="Yazı arka planı" value={overlay.background} options={OVERLAY_COLORS} none onChange={(background) => patch({ background })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><p className="text-sm font-medium">Konum</p><div className="flex gap-2" role="group" aria-label="Yazı konumu">{OVERLAY_POSITIONS.map((p) => <Button key={p.id} type="button" size="sm" variant={overlay.position === p.id ? "default" : "secondary"} aria-pressed={overlay.position === p.id} onClick={() => patch({ position: p.id })}>{p.label}</Button>)}</div></div>
        <div className="space-y-2"><p className="text-sm font-medium">Boyut</p><div className="flex gap-2" role="group" aria-label="Yazı boyutu">{OVERLAY_SIZES.map((s) => <Button key={s.id} type="button" size="sm" variant={overlay.size === s.id ? "default" : "secondary"} aria-pressed={overlay.size === s.id} onClick={() => patch({ size: s.id })}>{s.label}</Button>)}</div></div>
      </div>
      {overlay.text.trim() ? (
        <div className="flex min-h-20 items-center justify-center rounded-lg bg-secondary p-4" aria-label="Yazı örneği">
          <span className="max-w-full break-words rounded-md px-3 py-1 text-center text-lg font-bold" style={{ fontFamily: OVERLAY_FONTS.find((f) => f.id === overlay.font)?.css, color: overlay.color, backgroundColor: overlay.background === "none" ? "transparent" : overlay.background }}>{overlay.text}</span>
        </div>
      ) : null}
    </section>
    <section className="panel space-y-4 p-4">
      <h2 className="font-bold">3. Yayın platformlarını seç</h2>
      <details className="rounded-lg border border-border bg-secondary/40 p-3">
        <summary className="cursor-pointer text-sm font-semibold text-primary">RTMP adresi nasıl eklenir?</summary>
        <div className="mt-4 space-y-4 text-sm">
          <p>RTMP, görüntünü yayın platformuna gönderen adrestir. Platformun verdiği <strong>sunucu adresi</strong> ve <strong>yayın anahtarı</strong> gerekir. LiveKit adresini veya LiveKit API anahtarını bu kutulara yazma.</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Yayın yapmak istediğin platformun hesabına gir ve canlı yayın panelini aç.</li>
            <li>Sunucu adresini (RTMP URL / Server URL) ve yayın anahtarını (Stream Key) kopyala.</li>
            <li>Sunucu adresinin sonuna tek bir <strong>/</strong> koy ve yayın anahtarını ekle. Adres zaten / ile bitiyorsa tekrar ekleme. Anahtarın tamamını, varsa live_ başlangıcını da koru.</li>
            <li>Oluşan tam adresi aşağıdaki ilgili platformun “yayın adresi” kutusuna yapıştır. Platform zaten tam adres verdiyse anahtarı ikinci kez ekleme.</li>
            <li>“Görüntüyü hazırla”ya, ardından “Yayını başlat”a bas. Platformun panelini de kontrol et; ayrıca canlıya geçmeni istiyorsa oradan onayla.</li>
          </ol>
          <div className="rounded-md bg-background p-3">
            <p className="font-medium">YouTube için örnek birleştirme</p>
            <p className="mt-2 break-all text-muted-foreground">Sunucu: rtmp://a.rtmp.youtube.com/live2</p>
            <p className="text-muted-foreground">Anahtar: YAYIN_ANAHTARIN</p>
            <p className="mt-2 break-all">Tam adres: rtmp://a.rtmp.youtube.com/live2/YAYIN_ANAHTARIN</p>
            <p className="mt-2 text-xs text-muted-foreground">Bu yalnızca örnektir; YAYIN_ANAHTARIN yerine hesabının gerçek yayın anahtarını yaz.</p>
          </div>
          <div className="space-y-3">
            <p className="font-semibold">Yayın anahtarını nereden bulabilirsin?</p>
            <p><strong>YouTube:</strong> YouTube Studio’da Oluştur → Canlı yayın başlat bölümünü aç. Yayın/akış ayarlarından akış URL’sini ve anahtarını al. İlk canlı yayın için hesabının yayın izninin açılmasını beklemen gerekebilir.</p>
            <p><strong>Twitch:</strong> Yayıncı Paneli → Ayarlar → Yayın bölümündeki birincil yayın anahtarını kopyala. Bu uygulamada sunucu adresi olarak rtmp://live.twitch.tv/app kullan; sonuna / ve anahtarın tamamını ekle.</p>
            <p><strong>Facebook:</strong> Canlı yayın oluşturma ekranında yayın yazılımı seçeneğini aç. Gösterilen sunucu URL’si ve yayın anahtarını kullan; rtmps:// başlangıcını değiştirme.</p>
            <p><strong>TikTok:</strong> LIVE erişimin varsa canlı yayın panelinde yayın yazılımı seçeneğini ara. Sunucu URL’si ve anahtar gösteriliyorsa onları kullan. Bu seçenek her hesapta bulunmayabilir; her yayın öncesinde güncel bilgileri kontrol et.</p>
            <p className="text-xs text-muted-foreground">Platformlar menü adlarını değiştirebilir; “yayın yazılımı”, “akış” veya “stream key” başlıklarını ara.</p>
          </div>
          <p className="rounded-md border border-border p-3"><strong>Anahtarını gizli tut:</strong> Sohbette paylaşma veya ekran görüntüsüne koyma. Birine gönderdiysen platformdan yenile. Adres kabul edilmiyorsa başında/sonunda boşluk olmadığını ve doğru platform kutusunu kullandığını kontrol et.</p>
          <p className="text-muted-foreground">En az bir dış platformun yayın adresini eklemelisin. Çoklu yayın başladığında MarkChat ana ekranında da görünür; yalnızca MarkChat’te yayın açılamaz. LiveKit kullanım kotası ve ücretleri uygulanır.</p>
        </div>
      </details>
      <div className="space-y-2"><Label htmlFor="stream-title">Yayın başlığı (MarkChat’te görünür)</Label><Input id="stream-title" value={title} maxLength={STREAM_TITLE_MAX} disabled={active || busy} placeholder="Bu akşam ne oynuyorsun?" onChange={(e) => setTitle(e.target.value)} /></div>
      <p className="text-sm text-muted-foreground">Platformun yayın panelindeki sunucu adresini ve yayın anahtarını birleştirerek tam yayın adresini gir. En az bir platform adresi zorunludur; çoklu yayın MarkChat’te de görünür. Boş bıraktığın platforma yayın yapılmaz. Adresler kaydedilmez. TikTok yayın anahtarı yalnızca TikTok’un izin verdiği hesaplarda çıkar; her yayın öncesinde güncel adresini kontrol et.</p>
      {STREAM_PLATFORMS.map((p) => <div key={p.id} className="space-y-2"><Label htmlFor={`stream-${p.id}`}>{p.label} yayın adresi</Label><Input id={`stream-${p.id}`} type="password" autoComplete="off" value={destinations[p.id] ?? ""} disabled={active || busy} onChange={(e) => setDestinations((prev) => ({ ...prev, [p.id]: e.target.value }))} placeholder={p.example} /></div>)}
      <div className="flex flex-wrap gap-2"><Button disabled={!ready || busy || active} onClick={() => broadcast.mutate()}>{broadcast.isPending ? <Loader2 className="animate-spin" /> : <Radio />}Yayını başlat</Button><Button variant="destructive" disabled={busy || (!ready && !active)} onClick={() => finish.mutate()}>{finish.isPending ? <Loader2 className="animate-spin" /> : <Square />}Yayını bitir</Button></div>
    </section>
  </div>;
}
