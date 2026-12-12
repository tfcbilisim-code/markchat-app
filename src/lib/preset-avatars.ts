/** Ready-made profile photos, stored once in the private media bucket under `presets/avatars/`. */
const SHEET_SIZE = 25;
/** Cells removed from a sheet after review. */
const REMOVED = new Set(["s20_02", "s20_07", "s20_14", "s20_16"]);

export const PRESET_AVATAR_GROUPS = [
  { id: "anime", label: "Anime", sheets: [1, 2, 21, 22] },
  { id: "karakter", label: "Karakterler", sheets: [9, 10, 17, 24, 25] },
  { id: "hayvan", label: "Hayvanlar", sheets: [3, 7, 11, 19] },
  { id: "fantastik", label: "Fantastik", sheets: [4, 5, 6, 14, 23] },
  { id: "arac", label: "Araçlar", sheets: [8, 18] },
  { id: "manzara", label: "Manzara ve spor", sheets: [12, 13, 15] },
  { id: "sanat", label: "Sanat ve oyun", sheets: [16, 20] },
] as const;

export type PresetAvatarGroup = (typeof PRESET_AVATAR_GROUPS)[number]["id"];

const two = (n: number) => String(n).padStart(2, "0");

/** Storage paths of the ready-made photos in one group. */
export function presetAvatarPaths(group: PresetAvatarGroup): string[] {
  const sheets = PRESET_AVATAR_GROUPS.find((g) => g.id === group)?.sheets ?? [];
  return sheets.flatMap((sheet) =>
    Array.from({ length: SHEET_SIZE }, (_, i) => `s${two(sheet)}_${two(i + 1)}`)
      .filter((name) => !REMOVED.has(name))
      .map((name) => `presets/avatars/${name}.jpg`),
  );
}
