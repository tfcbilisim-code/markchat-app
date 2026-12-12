import { describe, expect, it } from "vitest";
import { VIDEO_MAX_BYTES, videoProblem } from "@/lib/video-post";

describe("post videos", () => {
  it("accepts MP4, WebM and MOV up to 50 MB", () => {
    for (const type of ["video/mp4", "video/webm;codecs=vp9", "video/quicktime"]) expect(videoProblem({ type, size: VIDEO_MAX_BYTES })).toBeNull();
  });
  it("rejects other files and videos over 50 MB", () => {
    expect(videoProblem({ type: "video/x-matroska", size: 10 })).toBe("Yalnızca MP4, WebM veya MOV video yükleyebilirsin");
    expect(videoProblem({ type: "image/png", size: 10 })).not.toBeNull();
    expect(videoProblem({ type: "video/mp4", size: VIDEO_MAX_BYTES + 1 })).toBe("Video en fazla 50 MB olabilir");
  });
});
