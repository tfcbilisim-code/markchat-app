/** Minecraft worlds and add-ons that can be attached to a post. The list is duplicated in the posts_file_path_check constraint. */
export const MC_EXTENSIONS = ["mcworld", "mcpack", "mcaddon", "mctemplate", "zip"] as const;
export const MC_MAX_BYTES = 50 * 1024 * 1024;
export const MC_ACCEPT = MC_EXTENSIONS.map((e) => `.${e}`).join(",");

export function mcExtension(name: string): string | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return (MC_EXTENSIONS as readonly string[]).includes(ext) && name.includes(".") ? ext : null;
}

/** Why a picked file cannot be shared, or null when it can. */
export function mcFileProblem(file: { name: string; size: number }): string | null {
  if (!mcExtension(file.name)) return "Yalnızca .mcworld, .mcpack, .mcaddon, .mctemplate ve .zip dosyaları paylaşılabilir";
  if (file.size <= 0) return "Dosya boş görünüyor";
  if (file.size > MC_MAX_BYTES) return "Dosya en fazla 50 MB olabilir";
  return null;
}

const KIND: Record<string, string> = { mcworld: "Minecraft dünyası", mcpack: "Minecraft paketi", mcaddon: "Minecraft eklentisi", mctemplate: "Minecraft şablonu", zip: "Minecraft dosyası (zip)" };

export function mcKindLabel(name: string): string {
  return KIND[mcExtension(name) ?? ""] ?? "Minecraft dosyası";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`;
}
