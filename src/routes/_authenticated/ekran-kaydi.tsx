import { createFileRoute } from "@tanstack/react-router";
import { Circle, Download, FolderOpen, MonitorUp, PictureInPicture2, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useRecording } from "@/components/mc/use-recording";
import { VideoEditor, type EditorSource } from "@/components/mc/video-editor";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/head";
import { canRecordScreen, formatDuration } from "@/lib/recorder";
import { canFloatWindow, openRecordingWindow } from "@/lib/recording-pip";
import { discardRecording, startRecording, stopRecording } from "@/lib/recording-session";

export const Route = createFileRoute("/_authenticated/ekran-kaydi")({
  head: () => pageHead("Ekran Kaydı", "Ekranını kaydet, videonu kes, hızlandır, filtre ve yazı ekle, cihazına indir."),
  component: ScreenRecordPage,
});

function ScreenRecordPage() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [floating, setFloating] = useState(false);
  const [withMic, setWithMic] = useState(false);
  const [picked, setPicked] = useState<EditorSource | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const { recording, seconds } = useRecording();

  useEffect(() => { setSupported(canRecordScreen()); setFloating(canFloatWindow()); }, []);
  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);

  async function begin() {
    const result = await startRecording(withMic);
    if (result === "started") setPicked(null);
    else if (result === "unsupported") toast.error("Bu tarayıcı ekran kaydedemiyor");
    else if (result === "failed") toast.error("Ekran kaydı başlatılamadı");
  }

  const live = seconds !== null;
  const source: EditorSource | null = picked ?? recording;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><MonitorUp className="size-7" /></span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Ekran Kaydı</h1>
          <p className="text-sm text-muted-foreground">Oyununu kaydet, videoyu düzenle ve cihazına indir. Videolar yalnızca senin cihazında kalır.</p>
        </div>
      </header>

      {supported === false ? (
        <section aria-labelledby="telefon-kayit" className="panel space-y-4 p-5">
          <div>
            <h2 id="telefon-kayit" className="text-lg font-bold">Telefonda ekran kaydı başlat</h2>
            <p className="mt-1 text-sm text-muted-foreground">Telefonlar, sitelerin ekranı kaydetmesine izin vermiyor; kaydı telefonunun kendi kaydedicisi alır, MarkChat videoyu düzenler.</p>
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li><strong>Android:</strong> ekranın üstünden iki kez aşağı çek, <strong>Ekran kaydı</strong> kutusuna dokun. <strong>iPhone:</strong> sağ üst köşeden aşağı çek, yuvarlak <strong>kayıt</strong> düğmesine dokun.</li>
            <li>Oyununu oyna; bitince kırmızı süre göstergesine dokunup kaydı durdur. Video galerine kaydedilir.</li>
            <li>MarkChat’e dön ve videoyu seç: kes, hızlandır, filtre ve yazı ekle.</li>
          </ol>
          <Button className="font-bold" onClick={() => file.current?.click()}><FolderOpen />Kaydettiğim videoyu seç</Button>
          <p className="text-xs text-muted-foreground">Kutuyu göremiyorsan Android’de hızlı ayarları düzenleyip “Ekran kaydı”nı, iPhone’da Ayarlar → Denetim Merkezi’nden “Ekran Kaydı”nı ekle.</p>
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
          <div className="flex flex-wrap items-center gap-3">
            {live ? (
              <>
                <p role="timer" className="inline-flex items-center gap-2 text-2xl font-bold tabular-nums">
                  <Circle className="size-4 fill-current text-destructive motion-safe:animate-pulse" aria-hidden="true" />
                  <span className="sr-only">Kayıt süresi </span>{formatDuration(seconds)}
                </p>
                <Button variant="destructive" className="font-bold" onClick={stopRecording}><Square />Kaydı bitir</Button>
              </>
            ) : (
              <Button className="font-bold" disabled={supported === null} onClick={() => void begin()}><Circle />{recording ? "Yeni kayıt başlat" : "Kaydı başlat"}</Button>
            )}
            {floating ? <Button variant="secondary" onClick={() => void openRecordingWindow()}><PictureInPicture2 />Oyunun üstünde göster</Button> : null}
          </div>
          <p className="text-xs text-muted-foreground">
            {live ? "Kayıt sürerken MarkChat sekmesini kapatma; uygulamada gezebilir veya oyuna geçebilirsin. " : ""}
            Yüzen baloncuktan da kaydı başlatıp bitirebilirsin.{floating ? " “Oyunun üstünde göster” diğer pencerelerin üstünde duran küçük bir kayıt penceresi açar." : ""}
          </p>
        </section>
      )}

      {recording ? (
        <section aria-label="Son kayıt" className="panel space-y-3 p-5">
          <h2 className="text-lg font-bold">Kaydın hazır</h2>
          <p className="text-sm text-muted-foreground">Süre: {formatDuration(recording.seconds)}. İndirmeden MarkChat’i kapatırsan kayıt silinir.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="font-bold"><a href={recording.url} download={recording.name}><Download />Videoyu indir</a></Button>
            <Button variant="secondary" onClick={discardRecording}><RotateCcw />Kaydı sil</Button>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="duzenle-baslik" className="panel space-y-4 p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <h2 id="duzenle-baslik" className="text-lg font-bold">Video düzenle</h2>
            <p className="text-sm text-muted-foreground">{source ? <span className="block truncate">{source.name}</span> : "Kaydını ya da cihazındaki bir videoyu kes, hızlandır, filtre ve yazı ekle."}</p>
          </div>
          <Button variant="secondary" onClick={() => file.current?.click()}><FolderOpen />Video seç</Button>
          <input
            ref={file}
            type="file"
            accept="video/*"
            className="sr-only"
            tabIndex={-1}
            aria-label="Cihazdan video seç"
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = "";
              if (!chosen) return;
              if (!chosen.type.startsWith("video/")) return void toast.error("Lütfen bir video dosyası seç");
              setPicked({ url: URL.createObjectURL(chosen), name: chosen.name });
            }}
          />
        </div>
        {source ? <VideoEditor key={source.url} source={source} /> : null}
        {picked && recording ? <Button variant="ghost" size="sm" onClick={() => setPicked(null)}>Son kaydıma dön</Button> : null}
      </section>
    </div>
  );
}
