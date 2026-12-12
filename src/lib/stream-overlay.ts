/** Text a broadcaster writes over their own picture. It is drawn into the video itself, so every platform and MarkChat viewers see it. */
export const OVERLAY_MAX = 80;
export const OVERLAY_FONTS = [
  { id: "sans", label: "Düz", css: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { id: "round", label: "Yuvarlak", css: "ui-rounded, 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif" },
  { id: "serif", label: "Serifli", css: "Georgia, 'Times New Roman', serif" },
  { id: "mono", label: "Kod", css: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },
  { id: "impact", label: "Kalın", css: "Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif" },
] as const;
export const OVERLAY_COLORS = ["#ffffff", "#111318", "#ff7a1a", "#ffd23f", "#39d98a", "#4da3ff", "#ff4d6d", "#b388ff"] as const;
export const OVERLAY_POSITIONS = [{ id: "top", label: "Üst" }, { id: "middle", label: "Orta" }, { id: "bottom", label: "Alt" }] as const;
export const OVERLAY_SIZES = [{ id: "s", label: "Küçük", ratio: 0.05 }, { id: "m", label: "Orta", ratio: 0.07 }, { id: "l", label: "Büyük", ratio: 0.095 }] as const;

export type Overlay = {
  text: string;
  font: (typeof OVERLAY_FONTS)[number]["id"];
  color: string;
  /** A colour, or "none" for text without a box. */
  background: string;
  position: (typeof OVERLAY_POSITIONS)[number]["id"];
  size: (typeof OVERLAY_SIZES)[number]["id"];
};
export const DEFAULT_OVERLAY: Overlay = { text: "", font: "sans", color: "#ffffff", background: "#ff7a1a", position: "bottom", size: "m" };

const MAX_LINES = 3;
type Measure = (text: string) => number;

/** Wraps to the width, breaking over-long words, and never returns more than three lines. */
export function overlayLines(text: string, measure: Measure, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  const push = (value: string) => { if (value) lines.push(value); };
  for (const word of text.trim().slice(0, OVERLAY_MAX).split(/\s+/).filter(Boolean)) {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined) <= maxWidth) { line = joined; continue; }
    push(line); line = "";
    let rest = word;
    while (rest && measure(rest) > maxWidth) {
      let cut = rest.length - 1;
      while (cut > 1 && measure(rest.slice(0, cut)) > maxWidth) cut--;
      push(rest.slice(0, cut)); rest = rest.slice(cut);
    }
    line = rest;
  }
  push(line);
  if (lines.length > MAX_LINES) { lines.length = MAX_LINES; lines[MAX_LINES - 1] = `${lines[MAX_LINES - 1]!.slice(0, -1)}…`; }
  return lines;
}

export function overlayFont(overlay: Overlay, height: number) {
  const px = Math.round(height * (OVERLAY_SIZES.find((s) => s.id === overlay.size) ?? OVERLAY_SIZES[1]).ratio);
  const family = (OVERLAY_FONTS.find((f) => f.id === overlay.font) ?? OVERLAY_FONTS[0]).css;
  return { px, css: `700 ${px}px ${family}` };
}

/** Where the text box sits; it always stays inside the frame. */
export function overlayLayout(width: number, height: number, overlay: Overlay, measure: Measure) {
  const { px } = overlayFont(overlay, height);
  const padX = px * 0.6, padY = px * 0.35, lineHeight = px * 1.25, margin = height * 0.05;
  const lines = overlayLines(overlay.text, measure, width * 0.9 - padX * 2);
  if (lines.length === 0) return null;
  const boxW = Math.min(width * 0.9, Math.max(...lines.map(measure)) + padX * 2);
  const boxH = lines.length * lineHeight + padY * 2;
  const y = overlay.position === "top" ? margin : overlay.position === "middle" ? (height - boxH) / 2 : height - boxH - margin;
  return { lines, px, padY, lineHeight, box: { x: (width - boxW) / 2, y, w: boxW, h: boxH } };
}

export function drawOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, overlay: Overlay) {
  if (!overlay.text.trim()) return;
  ctx.save();
  ctx.font = overlayFont(overlay, height).css;
  const layout = overlayLayout(width, height, overlay, (t) => ctx.measureText(t).width);
  if (!layout) { ctx.restore(); return; }
  const { box, lines, px, padY, lineHeight } = layout;
  if (overlay.background !== "none") {
    ctx.fillStyle = overlay.background;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(box.x, box.y, box.w, box.h, px * 0.3); else ctx.rect(box.x, box.y, box.w, box.h);
    ctx.fill();
  } else { ctx.shadowColor = "rgba(0,0,0,0.85)"; ctx.shadowBlur = px * 0.25; ctx.shadowOffsetY = px * 0.06; }
  ctx.fillStyle = overlay.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, width / 2, box.y + padY + lineHeight * (i + 0.5)));
  ctx.restore();
}
