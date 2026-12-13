/** App look chosen in settings: colour theme and overall screen (text) size. */
export const THEMES = [
  { id: "main", label: "Ana renk" },
  { id: "light", label: "Beyaz" },
  { id: "black", label: "Siyah" },
] as const;
export type Theme = (typeof THEMES)[number]["id"];

export const SCALES = [
  { value: 90, label: "Küçük" },
  { value: 100, label: "Normal" },
  { value: 110, label: "Büyük" },
  { value: 125, label: "Çok büyük" },
] as const;

export type DisplaySettings = { theme: Theme; ui_scale: number };
export const DEFAULT_DISPLAY: DisplaySettings = { theme: "main", ui_scale: 100 };

/** Turns stored or untrusted values into a valid setting, falling back to the defaults. */
export function normalizeDisplay(raw: { theme?: unknown; ui_scale?: unknown } | null | undefined): DisplaySettings {
  const theme = THEMES.find((t) => t.id === raw?.theme)?.id ?? DEFAULT_DISPLAY.theme;
  const ui_scale = SCALES.find((s) => s.value === raw?.ui_scale)?.value ?? DEFAULT_DISPLAY.ui_scale;
  return { theme, ui_scale };
}

const KEY = "markchat-display";

/** The copy kept on this device so the look applies before the account settings load. */
export function readStoredDisplay(): DisplaySettings {
  try {
    return normalizeDisplay(JSON.parse(window.localStorage.getItem(KEY) ?? "null") as DisplaySettings | null);
  } catch {
    return DEFAULT_DISPLAY;
  }
}

export function applyDisplay(settings: DisplaySettings): void {
  const root = document.documentElement;
  root.dataset["theme"] = settings.theme;
  root.style.fontSize = `${settings.ui_scale}%`;
  // Keep the browser's automatic recolouring off without overriding a chosen white theme.
  document.querySelector('meta[name="color-scheme"]')?.setAttribute(
    "content", settings.theme === "light" ? "only light" : "only dark",
  );
  try {
    window.localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private mode: the look still applies for this visit.
  }
}
