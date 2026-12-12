/** Rules for a video attached to a post, and the still image shown before it plays. */
export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

export const videoType = (type: string): string => (type.split(";")[0] ?? "").trim().toLowerCase();

/** Why a file cannot be posted as a video, or null when it can. */
export function videoProblem(file: { type: string; size: number }): string | null {
  if (!VIDEO_TYPES[videoType(file.type)]) return "Yalnızca MP4, WebM veya MOV video yükleyebilirsin";
  if (file.size > VIDEO_MAX_BYTES) return "Video en fazla 50 MB olabilir";
  return null;
}

/** Grabs an early frame as a JPEG cover; null when the browser cannot decode the video. Browser only. */
export async function makeVideoPoster(file: File): Promise<File | null> {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("load"));
      setTimeout(() => reject(new Error("timeout")), 8000);
    });
    if (video.duration > 0.2) {
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve();
        setTimeout(resolve, 2000);
        video.currentTime = 0.1;
      });
    }
    if (!video.videoWidth) return null;
    const scale = Math.min(1, 720 / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
    return blob ? new File([blob], "poster.jpg", { type: "image/jpeg" }) : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
