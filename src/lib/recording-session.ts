/**
 * The one screen recording of this tab. It lives outside React so the recording
 * keeps running while the user moves between pages and the bubble can control it.
 */
import { canRecordScreen, pickRecordingMime, recordingFileName } from "./recorder";

export type Recording = { url: string; name: string; seconds: number };
export type RecordingState = { startedAt: number | null; recording: Recording | null };
export type StartResult = "started" | "unsupported" | "cancelled" | "failed";

export const IDLE_RECORDING: RecordingState = { startedAt: null, recording: null };
let state: RecordingState = IDLE_RECORDING;
let stopCurrent: (() => void) | null = null;
const listeners = new Set<() => void>();

function set(next: RecordingState) {
  state = next;
  listeners.forEach((notify) => notify());
}

export const getRecordingState = () => state;
export function subscribeRecording(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export async function startRecording(withMic: boolean): Promise<StartResult> {
  if (state.startedAt !== null) return "started";
  if (!canRecordScreen()) return "unsupported";
  const mime = pickRecordingMime((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) return "unsupported";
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
    recorder.onstop = () => {
      release();
      stopCurrent = null;
      const recording = chunks.length > 0
        ? { url: URL.createObjectURL(new Blob(chunks, { type: mime })), name: recordingFileName(startedAt, mime), seconds: (Date.now() - startedAt.getTime()) / 1000 }
        : null;
      set({ startedAt: null, recording });
    };
    stopCurrent = () => { if (recorder.state !== "inactive") recorder.stop(); };
    // The browser's own "stop sharing" button ends the recording too.
    screen.getVideoTracks()[0]?.addEventListener("ended", () => stopCurrent?.());
    if (state.recording) URL.revokeObjectURL(state.recording.url);
    set({ startedAt: startedAt.getTime(), recording: null });
    recorder.start(1000);
    return "started";
  } catch (error) {
    release();
    return error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "AbortError") ? "cancelled" : "failed";
  }
}

export function stopRecording(): void {
  stopCurrent?.();
}

export function discardRecording(): void {
  if (!state.recording) return;
  URL.revokeObjectURL(state.recording.url);
  set({ ...state, recording: null });
}
