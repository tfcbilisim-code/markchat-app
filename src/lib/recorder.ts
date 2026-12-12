/** Screen recording helpers; the browser does the capture, nothing is uploaded. */
const MIMES = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"] as const;

/** First recording format this browser can write, or null when it can write none. */
export function pickRecordingMime(isSupported: (mime: string) => boolean): string | null {
  return MIMES.find((mime) => isSupported(mime)) ?? null;
}

export function recordingFileName(startedAt: Date, mime: string): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${startedAt.getFullYear()}-${pad(startedAt.getMonth() + 1)}-${pad(startedAt.getDate())}_${pad(startedAt.getHours())}-${pad(startedAt.getMinutes())}`;
  return `markchat-kayit_${stamp}.${mime.startsWith("video/mp4") ? "mp4" : "webm"}`;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const pad = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(s / 3600);
  return `${hours > 0 ? `${hours}:` : ""}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/** Phone browsers do not offer screen capture; desktop browsers do. */
export function canRecordScreen(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getDisplayMedia === "function" && typeof MediaRecorder !== "undefined";
}
