/** Rules of the in-browser video editor; the video is processed on the device and never uploaded. */
export const MIN_CLIP = 1;
export const SPEEDS = [0.5, 1, 1.5, 2] as const;
export const TEXT_MAX = 60;

export const FILTERS = [
  { id: "none", label: "Normal", css: "none" },
  { id: "vivid", label: "Canlı", css: "saturate(1.5) contrast(1.1)" },
  { id: "mono", label: "Siyah beyaz", css: "grayscale(1)" },
  { id: "warm", label: "Sıcak", css: "sepia(0.35) saturate(1.3)" },
  { id: "cool", label: "Soğuk", css: "hue-rotate(15deg) saturate(1.2) brightness(1.05)" },
  { id: "cinema", label: "Sinematik", css: "contrast(1.25) brightness(0.9)" },
] as const;
export type FilterId = (typeof FILTERS)[number]["id"];

export const TEXT_PLACES = [
  { id: "top", label: "Üstte", ratio: 0.12 },
  { id: "middle", label: "Ortada", ratio: 0.5 },
  { id: "bottom", label: "Altta", ratio: 0.88 },
] as const;
export type TextPlace = (typeof TEXT_PLACES)[number]["id"];

export type Trim = { start: number; end: number };

/** Moves one end of the cut; the clip never gets shorter than MIN_CLIP or leaves the video. */
export function moveTrim(trim: Trim, edge: "start" | "end", value: number, duration: number): Trim {
  const total = Math.max(0, duration);
  if (total <= MIN_CLIP) return { start: 0, end: total };
  if (edge === "start") return { start: Math.min(Math.max(0, value), trim.end - MIN_CLIP), end: trim.end };
  return { start: trim.start, end: Math.max(Math.min(total, value), trim.start + MIN_CLIP) };
}

/** Length of the finished video: the cut part played at the chosen speed. */
export function outputSeconds(trim: Trim, speed: number): number {
  return Math.max(0, trim.end - trim.start) / speed;
}

/** Output frame size: at most `max` on the longer side, even numbers (encoders require them). */
export function canvasSize(width: number, height: number, max = 1280): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  const even = (n: number) => Math.max(2, Math.round((n * scale) / 2) * 2);
  return { width: even(width), height: even(height) };
}

export function editedFileName(original: string, mime: string): string {
  const base = original.replace(/\.[^.]+$/, "") || "video";
  return `${base}_duzenlendi.${mime.startsWith("video/mp4") ? "mp4" : "webm"}`;
}
