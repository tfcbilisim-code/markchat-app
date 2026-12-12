/**
 * Desktop Chrome/Edge only: a small always-on-top window with the recording timer
 * and a start/stop button, so the control stays visible over a game window.
 * Phones have no such window. It is a separate document, so it copies the app's colours.
 */
import { formatDuration } from "./recorder";
import { getRecordingState, startRecording, stopRecording, subscribeRecording } from "./recording-session";

type PipHost = { requestWindow(options: { width: number; height: number }): Promise<Window> };
const host = (): PipHost | null =>
  typeof window !== "undefined" && "documentPictureInPicture" in window ? (window as unknown as { documentPictureInPicture: PipHost }).documentPictureInPicture : null;

export const canFloatWindow = (): boolean => host() !== null;

export async function openRecordingWindow(): Promise<boolean> {
  const api = host();
  if (!api) return false;
  let pip: Window;
  try {
    pip = await api.requestWindow({ width: 240, height: 130 });
  } catch {
    return false;
  }
  const app = getComputedStyle(document.body);
  const primary = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() || app.color;
  const doc = pip.document;
  doc.title = "MarkChat kayıt";
  Object.assign(doc.body.style, { margin: "0", padding: "12px", background: app.backgroundColor, color: app.color, fontFamily: app.fontFamily, display: "grid", gap: "10px", justifyItems: "center", alignContent: "center", height: "100vh", boxSizing: "border-box" });
  const time = doc.createElement("p");
  Object.assign(time.style, { margin: "0", fontSize: "22px", fontWeight: "700", fontVariantNumeric: "tabular-nums" });
  const button = doc.createElement("button");
  Object.assign(button.style, { border: "0", borderRadius: "999px", padding: "8px 18px", fontSize: "14px", fontWeight: "700", cursor: "pointer", background: primary, color: app.backgroundColor });
  doc.body.append(time, button);
  const render = () => {
    const { startedAt } = getRecordingState();
    time.textContent = startedAt === null ? "Kayıt kapalı" : `● ${formatDuration((Date.now() - startedAt) / 1000)}`;
    button.textContent = startedAt === null ? "Kaydı başlat" : "Kaydı bitir";
  };
  button.addEventListener("click", () => {
    if (getRecordingState().startedAt === null) void startRecording(false);
    else stopRecording();
  });
  render();
  const unsubscribe = subscribeRecording(render);
  const timer = window.setInterval(render, 500);
  pip.addEventListener("pagehide", () => { unsubscribe(); window.clearInterval(timer); });
  return true;
}
