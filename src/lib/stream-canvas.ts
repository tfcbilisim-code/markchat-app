import { drawOverlay, type Overlay } from "./stream-overlay";

const WIDTH = 1280, HEIGHT = 720, FPS = 30;

/**
 * Draws the camera or screen plus the broadcaster's text onto one canvas and returns it as a video stream.
 * A worker drives the clock because browsers slow page timers down while the player is in their game.
 */
export function startCompositor(source: MediaStream, getOverlay: () => Overlay) {
  const video = document.createElement("video");
  video.muted = true; video.playsInline = true; video.srcObject = source;
  void video.play().catch(() => undefined);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Görüntü hazırlanamadı.");
  const draw = () => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (video.videoWidth > 0) {
      const scale = Math.min(WIDTH / video.videoWidth, HEIGHT / video.videoHeight);
      const w = video.videoWidth * scale, h = video.videoHeight * scale;
      ctx.drawImage(video, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
    }
    drawOverlay(ctx, WIDTH, HEIGHT, getOverlay());
  };
  draw();
  let worker: Worker | null = null, timer: number | null = null, workerUrl: string | null = null;
  try {
    workerUrl = URL.createObjectURL(new Blob([`setInterval(function(){postMessage(0)},${Math.round(1000 / FPS)})`], { type: "text/javascript" }));
    worker = new Worker(workerUrl);
    worker.onmessage = draw;
  } catch { timer = window.setInterval(draw, 1000 / FPS); }
  const stream = canvas.captureStream(FPS);
  return {
    stream,
    stop() {
      worker?.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      if (timer !== null) window.clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      source.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    },
  };
}
