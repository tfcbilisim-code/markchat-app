import { createFileRoute } from "@tanstack/react-router";
import { Circle, Download, MonitorUp, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/head";
import { canRecordScreen, formatDuration, pickRecordingMime, recordingFileName } from "@/lib/recorder";

export const Route = createFileRoute("/_authenticated/ekran-kaydi")({
  head: () => pageHead("Ekran Kaydı", "Oyununu veya ekranını kaydet, videoyu cihazına indir."),
  component: ScreenRecordPage,
});

type Recording = { url: string; name: string };

function ScreenRecordPage() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [withMic, setWithMic] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => setSupported(canRecordScreen()), []);
  // Leaving the page ends the capture so the screen and microphone are never left shared.
  useEffect(() => () => stop.current?.(), []);
  useEffect(() => () => { if (recording) URL.revokeObjectURL(recording.url); }, [recording]);

  async function begin() {
    const mime = pickRecordingMime((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) {
      toast.error("Bu tarayıcı video kaydedemiyor");
      return;
    }
    const streams: MediaStream[] = [];
    let audioContext: AudioContext | null = null;
    const release = () => {
      streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
      void audioContext?.close();
    };
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      streams.push(screen);
      const tracks: MediaStreamTrack[] = [...screen.getVideoTracks()];
      if (withMic) {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
        streams.push(mic);
        // Game sound and the microphone are mixed into one audio track.
        audioContext = new AudioContext();
        const mix = audioContext.createMediaStreamDestination();
        if (screen.getAudioTracks().length > 0) audioContext.createMediaStreamSource(screen).connect(mix);
        audioContext.createMediaStreamSource(mic).connect(mix);
        tracks.push(...mix.stream.getAudioTracks());
      } else {
        tracks.push(...screen.getAudioTracks());
      }
      const startedAt = new Date();
      const recorder = new MediaRecorder(new MediaStream(tracks), { mimeType: mime });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      const timer = window.setInterval(() => setSeconds((Date.now() - startedAt.getTime()) / 1000), 500);
      recorder.onstop = () => {
        window.clearInterval(timer);
        release();
        stop.current = null;
        setSeconds(null);
        if (chunks.length > 0) setRecording({ url: URL.createObjectURL(new Blob(chunks, { type: mime })), name: recordingFileName(startedAt, mime) });
      };
      stop.current = () => { if (recorder.state !== "inactive") recorder.stop(); };
      // The browser's own "stop sharing" button ends the recording too.
      screen.getVideoTracks()[0]?.addEventListener("ended", () => stop.current?.());
      setRecording(null);
      setSeconds(0);
      recorder.start(1000);
    } catch (error) {
      release();
      if (!(error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "AbortError"))) toast.error("Ekran kaydı başlatılamadı");
    }
  }

  const live = seconds !== null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><MonitorUp className="size-7" /></span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Ekran Kaydı</h1>
          <p className="text-sm text-muted-foreground">Oyununu kaydet, videoyu cihazına indir. Kayıt yalnızca senin cihazında kalır.</p>
        </div>
      </header>

      {supported === false ? (
        <section className="panel space-y-2 p-5">
          <h2 className="text-lg font-bold">Bu cihazda ekran kaydı açılamıyor</h2>
          <p className="text-sm text-muted-foreground">Telefon tarayıcıları sitelerin ekranı kaydetmesine izin vermiyor. Bilgisayardan (Chrome, Edge, Firefox) girdiğinde bu sayfadan kayıt alabilirsin; telefonda oyun kaydı için telefonun kendi ekran kaydedicisini kullanabilirsin.</p>
        </section>
      ) : (
        <section className="panel space-y-4 p-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <Label htmlFor="kayit-mikrofon" className="min-w-0">
              <span className="block font-semibold">Mikrofon sesimi de kaydet</span>
              <span className="mt-0.5 block text-xs font-normal text-muted-foreground">Kapalıyken yalnızca paylaştığın ekranın sesi kaydedilir.</span>
            </Label>
            <Switch id="kayit-mikrofon" checked={withMic} disabled={live} onCheckedChange={setWithMic} />
          </div>
          {live ? (
            <div className="flex flex-wrap items-center gap-4">
              <p role="timer" className="inline-flex items-center gap-2 text-2xl font-bold tabular-nums">
                <Circle className="size-4 fill-current text-destructive motion-safe:animate-pulse" aria-hidden="true" />
                <span className="sr-only">Kayıt süresi </span>{formatDuration(seconds)}
              </p>
              <Button variant="destructive" className="font-bold" onClick={() => stop.current?.()}><Square />Kaydı bitir</Button>
              <p className="w-full text-xs text-muted-foreground">Kayıt sürerken bu sayfayı kapatma; oyuna geçebilirsin.</p>
            </div>
          ) : (
            <Button className="font-bold" disabled={supported === null} onClick={() => void begin()}><Circle />{recording ? "Yeni kayıt başlat" : "Kaydı başlat"}</Button>
          )}
        </section>
      )}

      {recording ? (
        <section aria-label="Son kayıt" className="panel space-y-4 p-5">
          <h2 className="text-lg font-bold">Kaydın hazır</h2>
          <video src={recording.url} controls playsInline className="aspect-video w-full rounded-lg bg-black" />
          <div className="flex flex-wrap gap-2">
            <Button asChild className="font-bold"><a href={recording.url} download={recording.name}><Download />Videoyu indir</a></Button>
            <Button variant="secondary" onClick={() => setRecording(null)}><RotateCcw />Kaydı sil</Button>
          </div>
          <p className="text-xs text-muted-foreground">İndirmeden sayfadan çıkarsan kayıt silinir.</p>
        </section>
      ) : null}
    </div>
  );
}
