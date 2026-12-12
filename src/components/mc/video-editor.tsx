import { Download, Pause, Play, Scissors, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { formatDuration, pickRecordingMime } from "@/lib/recorder";
import { canvasSize, editedFileName, FILTERS, moveTrim, outputSeconds, SPEEDS, TEXT_MAX, TEXT_PLACES, type FilterId, type TextPlace, type Trim } from "@/lib/video-edit";
import { cn } from "@/lib/utils";

export type EditorSource = { url: string; name: string; seconds?: number };
type Edited = { url: string; name: string };

const CHIP = "rounded-full border px-3 py-1.5 text-sm font-semibold";
const chip = (active: boolean) => cn(CHIP, active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary");
// Caption on the video itself: white with a dark edge, the same in the preview and the saved file.
const CAPTION = { color: "#fff", textShadow: "0 0 4px #000, 0 2px 6px #000" } as const;

/** Recordings made by the browser often report no length; seeking far ahead makes the browser measure it. */
function measureDuration(video: HTMLVideoElement): Promise<number> {
  if (Number.isFinite(video.duration)) return Promise.resolve(video.duration);
  return new Promise((resolve) => {
    const done = () => {
      if (!Number.isFinite(video.duration)) return;
      video.removeEventListener("durationchange", done);
      video.currentTime = 0;
      resolve(video.duration);
    };
    video.addEventListener("durationchange", done);
    video.currentTime = Number.MAX_SAFE_INTEGER;
  });
}

const once = (target: EventTarget, name: string) => new Promise<void>((resolve) => target.addEventListener(name, () => resolve(), { once: true }));

/** Cuts, speeds up, mutes, filters and captions a video on the device, then offers it as a download. */
export function VideoEditor({ source }: { source: EditorSource }) {
  const preview = useRef<HTMLVideoElement>(null);
  const cancel = useRef<(() => void) | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [trim, setTrim] = useState<Trim>({ start: 0, end: 0 });
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [filter, setFilter] = useState<FilterId>("none");
  const [text, setText] = useState("");
  const [place, setPlace] = useState<TextPlace>("bottom");
  const [progress, setProgress] = useState<number | null>(null);
  const [edited, setEdited] = useState<Edited | null>(null);

  const css = FILTERS.find((f) => f.id === filter)?.css ?? "none";
  const ratio = TEXT_PLACES.find((p) => p.id === place)?.ratio ?? 0.88;
  const caption = text.trim();

  useEffect(() => () => cancel.current?.(), []);
  useEffect(() => () => { if (edited) URL.revokeObjectURL(edited.url); }, [edited]);
  useEffect(() => { if (preview.current) preview.current.playbackRate = speed; }, [speed]);

  async function onLoaded() {
    const video = preview.current;
    if (!video || duration !== null) return;
    const total = source.seconds && !Number.isFinite(video.duration) ? source.seconds : await measureDuration(video);
    setDuration(total);
    setTrim({ start: 0, end: total });
  }

  function togglePlay() {
    const video = preview.current;
    if (!video) return;
    if (!video.paused) return video.pause();
    if (video.currentTime < trim.start || video.currentTime >= trim.end - 0.05) video.currentTime = trim.start;
    video.playbackRate = speed;
    void video.play();
  }

  function change(edge: "start" | "end", value: number) {
    if (duration === null) return;
    const next = moveTrim(trim, edge, value, duration);
    setTrim(next);
    const video = preview.current;
    if (video) {
      video.pause();
      video.currentTime = edge === "start" ? next.start : Math.max(next.start, next.end - 0.1);
    }
  }

  async function save() {
    if (duration === null) return;
    const mime = pickRecordingMime((m) => MediaRecorder.isTypeSupported(m));
    if (typeof MediaRecorder === "undefined" || !mime) {
      toast.error("Bu tarayıcı video kaydedemiyor");
      return;
    }
    preview.current?.pause();
    setEdited(null);
    setProgress(0);
    const video = document.createElement("video");
    video.playsInline = true;
    video.preload = "auto";
    video.src = source.url;
    let audio: AudioContext | null = null;
    let frame = 0;
    let stream: MediaStream | null = null;
    let finished = false;
    const cleanup = () => {
      finished = true;
      window.cancelAnimationFrame(frame);
      video.pause();
      video.removeAttribute("src");
      stream?.getTracks().forEach((t) => t.stop());
      void audio?.close();
      cancel.current = null;
    };
    cancel.current = () => { cleanup(); setProgress(null); };
    try {
      await once(video, "loadedmetadata");
      const { width, height } = canvasSize(video.videoWidth, video.videoHeight);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      if (css !== "none" && !("filter" in ctx)) toast.warning("Bu tarayıcı filtreyi videoya işleyemiyor; video filtresiz kaydedilecek");
      stream = canvas.captureStream(30);
      if (muted) {
        video.muted = true;
      } else {
        // The sound goes into the file instead of the speakers while saving.
        audio = new AudioContext();
        const out = audio.createMediaStreamDestination();
        audio.createMediaElementSource(video).connect(out);
        out.stream.getAudioTracks().forEach((t) => stream?.addTrack(t));
      }
      video.currentTime = trim.start;
      await once(video, "seeked");
      if (finished) return;
      const recorder = new MediaRecorder(stream, { mimeType: mime });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      recorder.onstop = () => {
        const aborted = finished;
        cleanup();
        setProgress(null);
        if (aborted || chunks.length === 0) return;
        setEdited({ url: URL.createObjectURL(new Blob(chunks, { type: mime })), name: editedFileName(source.name, mime) });
        toast.success("Videon hazır");
      };
      const draw = () => {
        if (finished) return;
        ctx.filter = css;
        ctx.drawImage(video, 0, 0, width, height);
        ctx.filter = "none";
        if (caption) {
          ctx.font = `700 ${Math.round(height * 0.07)}px system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.lineJoin = "round";
          ctx.lineWidth = Math.max(2, height * 0.012);
          ctx.strokeStyle = "#000";
          ctx.fillStyle = CAPTION.color;
          ctx.strokeText(caption, width / 2, height * ratio, width * 0.94);
          ctx.fillText(caption, width / 2, height * ratio, width * 0.94);
        }
        setProgress(Math.min(100, ((video.currentTime - trim.start) / Math.max(0.01, trim.end - trim.start)) * 100));
        if (video.currentTime >= trim.end || video.ended) {
          video.pause();
          if (recorder.state !== "inactive") recorder.stop();
          return;
        }
        frame = window.requestAnimationFrame(draw);
      };
      video.playbackRate = speed;
      recorder.start(1000);
      await video.play();
      draw();
    } catch {
      cleanup();
      setProgress(null);
      toast.error("Video düzenlenemedi");
    }
  }

  const busy = progress !== null;
  const ready = duration !== null;

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-lg bg-black">
        <video
          ref={preview}
          src={source.url}
          muted={muted}
          playsInline
          preload="metadata"
          style={{ filter: css }}
          className="aspect-video w-full"
          onLoadedMetadata={() => void onLoaded()}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            if (ready && !video.paused && video.currentTime >= trim.end) {
              video.pause();
              video.currentTime = trim.start;
            }
          }}
        />
        {caption ? (
          <p aria-hidden="true" style={{ ...CAPTION, top: `${ratio * 100}%` }} className="pointer-events-none absolute inset-x-2 -translate-y-1/2 truncate text-center text-lg font-bold sm:text-2xl">{caption}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" disabled={!ready || busy} onClick={togglePlay}>{playing ? <Pause /> : <Play />}{playing ? "Duraklat" : "Önizle"}</Button>
        <p className="text-sm text-muted-foreground" data-testid="edit-length">
          {ready ? `Yeni süre: ${formatDuration(Math.round(outputSeconds(trim, speed)))}` : "Video yükleniyor…"}
        </p>
      </div>

      <fieldset disabled={!ready || busy} className="space-y-5">
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 font-bold"><Scissors className="size-4" aria-hidden="true" />Kes</h3>
          {(["start", "end"] as const).map((edge) => (
            <div key={edge} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-3">
              <Label htmlFor={`kes-${edge}`}>{edge === "start" ? "Başlangıç" : "Bitiş"}</Label>
              <input
                id={`kes-${edge}`}
                type="range"
                min={0}
                max={duration ?? 0}
                step={0.1}
                value={trim[edge]}
                onChange={(event) => change(edge, Number(event.target.value))}
                className="h-11 w-full accent-primary"
              />
              <span className="text-right text-sm tabular-nums text-muted-foreground">{formatDuration(trim[edge])}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <h3 className="font-bold">Hız</h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Hız">
            {SPEEDS.map((value) => (
              <button key={value} type="button" aria-pressed={speed === value} onClick={() => setSpeed(value)} className={chip(speed === value)}>{String(value).replace(".", ",")}x</button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-bold">Filtre</h3>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtre">
            {FILTERS.map((item) => (
              <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} className={chip(filter === item.id)}>{item.label}</button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="video-yazi" className="text-base font-bold">Video üstü yazı</Label>
          <Input id="video-yazi" value={text} maxLength={TEXT_MAX} placeholder="Örn. Son tur!" onChange={(event) => setText(event.target.value)} />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Yazının yeri">
            {TEXT_PLACES.map((item) => (
              <button key={item.id} type="button" aria-pressed={place === item.id} onClick={() => setPlace(item.id)} className={chip(place === item.id)}>{item.label}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Label htmlFor="video-sessiz" className="min-w-0 font-semibold">Sesi kapat</Label>
          <Switch id="video-sessiz" checked={muted} onCheckedChange={setMuted} />
        </div>
      </fieldset>

      {busy ? (
        <div className="space-y-2" role="status">
          <Progress value={progress} aria-label="Video hazırlanıyor" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Video hazırlanıyor… %{Math.round(progress)}. Bu sırada sayfayı açık tut.</p>
            <Button size="sm" variant="ghost" onClick={() => cancel.current?.()}><X />Vazgeç</Button>
          </div>
        </div>
      ) : (
        <Button className="font-bold" disabled={!ready} onClick={() => void save()}><Scissors />Düzenlenmiş videoyu hazırla</Button>
      )}

      {edited ? (
        <section aria-label="Düzenlenmiş video" className="space-y-3 border-t border-border pt-4">
          <h3 className="font-bold">Düzenlenmiş videon</h3>
          <video src={edited.url} controls playsInline className="aspect-video w-full rounded-lg bg-black" />
          <Button asChild className="font-bold"><a href={edited.url} download={edited.name}><Download />Düzenlenmiş videoyu indir</a></Button>
        </section>
      ) : null}
    </div>
  );
}
