import { z } from "zod";

/** Games a player can open a shared room for. */
export const ROOM_GAMES = ["minecraft", "brawl_stars", "cs2", "valorant", "lol", "roblox", "among_us", "pubg_mobile", "mobile_legends", "clash_royale", "clash_of_clans", "gacha_life", "irl"] as const;
export type RoomGame = (typeof ROOM_GAMES)[number];

/** Games whose room is joined with free text the host writes (a lobby code, an invite link or an in-game name). */
const INFO_HELP = "İstersen oda kodunu, davet bağlantını ya da oyun içi adını yaz; arkadaşların bunu kopyalayıp oyunda sana katılır. Boş bırakırsan oda yalnızca sohbet ve sesli sohbet için açılır.";
function info(label: string, placeholder: string) {
  return { label, field: "Oda kodu, davet bağlantısı ya da oyun içi ad", placeholder, help: INFO_HELP };
}

export const ROOM_COPY: Record<RoomGame, { label: string; field: string; placeholder: string; help: string }> = {
  minecraft: {
    label: "Minecraft",
    field: "Sunucu adresi ve portu",
    placeholder: "oyun.sunucum.com:19132",
    help: "Microsoft (Xbox) oyuncu etiketini yaz: arkadaşların tek dokunuşla Xbox profilini açıp seni arkadaş ekler, sonra Minecraft’ta Arkadaşlar sekmesinden dünyana katılır. Sunucun varsa adresini de yazabilirsin (port yazmazsan 19132 kullanılır). İkisinden biri yeterli.",
  },
  among_us: {
    label: "Among Us",
    field: "Oda kodu",
    placeholder: "ABCDEF",
    help: "Oyunda çevrim içi oda kur ve ekranın altındaki 4 ya da 6 harfli kodu yaz. Arkadaşların kodu kopyalayıp oyunda “Kod gir” ile katılır.",
  },
  roblox: {
    label: "Roblox",
    field: "Roblox paylaşım bağlantısı",
    placeholder: "https://www.roblox.com/share?code=…",
    help: "Roblox’ta haritayı aç, Paylaş’a dokunup bağlantıyı kopyala ve buraya yapıştır. Bağlantı https://www.roblox.com/share ile başlamalı.",
  },
  brawl_stars: info("Brawl Stars", "Takım kodu ya da davet bağlantısı"),
  cs2: info("Counter-Strike 2", "Lobi kodu ya da Steam arkadaş kodu"),
  valorant: info("Valorant", "Parti kodu ya da Riot kimliği (Ad#TR1)"),
  lol: info("League of Legends", "Riot kimliği (Ad#TR1)"),
  pubg_mobile: info("PUBG Mobile", "Oda kimliği ya da oyuncu kimliği"),
  mobile_legends: info("Mobile Legends", "Lobi bilgisi ya da oyuncu kimliği"),
  clash_royale: info("Clash Royale", "Davet bağlantısı ya da oyuncu etiketi"),
  clash_of_clans: info("Clash of Clans", "Klan etiketi ya da davet bağlantısı"),
  gacha_life: info("Gacha Life", "Oyun içi ad"),
  irl: { ...info("IRL", "Konu ya da bağlantı"), help: "Oyun dışı sohbet odası: istersen bir konu ya da bağlantı yaz, boş da bırakabilirsin." },
};

/** Seats in a room's voice chat; the database enforces the same number. */
export const VOICE_LIMIT = 5;
/** Speakers in a group voice chat at once; the database enforces the same cap. */
export const GROUP_VOICE_LIMIT = 8;
/** A seat counts as taken while its speaker checked in within this many milliseconds. */
export const VOICE_SEAT_TTL = 40_000;
export const ROOM_MESSAGE_MAX = 500;

/** Popularity a room earns: 100 per visiting player plus every jeton gifted in it. The database keeps the stored total. */
export function roomPopularity(visitors: number, giftedJetons: number): number {
  return Math.max(0, visitors) * 100 + Math.max(0, giftedJetons);
}

/** How long a room has been open, as hours:minutes,seconds (00:00,00). */
export function roomClock(createdAt: string, now: number): string {
  const total = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(Math.floor(total / 3600))}:${two(Math.floor((total % 3600) / 60))},${two(total % 60)}`;
}

/** Of two speakers, the one with the smaller id starts the connection, so both never call at once. */
export function startsVoiceLink(meId: string, otherId: string): boolean {
  return meId < otherId;
}

/** Why a room gift cannot be sent, or null when it can; the database enforces the same rules. */
export function roomGiftProblem(amount: number, balance: number, isHost: boolean): string | null {
  if (isHost) return "Kendi odana hediye gönderemezsin";
  if (!Number.isInteger(amount) || amount < 1) return "En az 1 jeton gönderebilirsin";
  if (amount > 100_000) return "Tek seferde en fazla 100.000 jeton gönderebilirsin";
  if (amount > balance) return "Yeterli jetonun yok";
  return null;
}

export const ROOM_BACKGROUNDS = [
  { id: "plain", label: "Düz", className: "bg-background" },
  { id: "orange", label: "Turuncu", className: "bg-primary/10" },
  { id: "forest", label: "Orman", className: "bg-success/10" },
  { id: "ocean", label: "Okyanus", className: "bg-nav-discover/10" },
] as const;

/** True for the games that take free-text room info instead of a checked address, code or link. */
 export function isInfoGame(game: string): boolean {
  return game !== "minecraft" && game !== "roblox" && game !== "among_us";
}

/** The https link inside free-text room info, when the whole text is one. */
export function roomInfoLink(target: string): string | null {
  if (!/^https:\/\/\S+$/.test(target)) return null;
  try {
    const url = new URL(target);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const HOST = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/;

/** Normalizes what the host typed into the stored target, or null when it is not valid for the game. */
export function parseRoomTarget(game: RoomGame, value: string): string | null {
  const input = value.trim();
  if (!input) return null;
  if (isInfoGame(game)) {
    const text = input.replace(/\s+/g, " ");
    // eslint-disable-next-line no-control-regex
    return text.length <= 120 && !/[\u0000-\u001f\u007f-\u009f]/.test(text) ? text : null;
  }
  if (game === "among_us") {
    const code = input.replace(/\s+/g, "").toUpperCase();
    return /^([A-Z]{4}|[A-Z]{6})$/.test(code) ? code : null;
  }
  if (game === "minecraft") {
    const parts = input.toLowerCase().split(/[:\s]+/);
    if (parts.length > 2) return null;
    const host = parts[0] ?? "";
    const port = parts[1] === undefined ? 19132 : Number(parts[1]);
    if (!HOST.test(host) || host.includes("..") || host.length > 253) return null;
    if (parts[1] !== undefined && !/^\d{1,5}$/.test(parts[1])) return null;
    if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
    return `${host}:${port}`;
  }
  try {
    const url = new URL(input.includes("://") ? input : `https://${input}`);
    if (url.protocol !== "https:" || url.port || url.username || url.password) return null;
    if (!["www.roblox.com", "roblox.com", "web.roblox.com"].includes(url.hostname)) return null;
    if (/^\/share\/?$/.test(url.pathname)) {
      const code = url.searchParams.get("code") ?? "";
      const type = url.searchParams.get("type") ?? "ExperienceDetails";
      return /^[A-Za-z0-9]{6,64}$/.test(code) && /^[A-Za-z]{1,40}$/.test(type) ? `share:${code}:${type}` : null;
    }
    const match = /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/games\/(\d{1,20})(?:\/|$)/.exec(url.pathname);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export const roomShareSchema = z
  .object({
    game: z.string().refine((g) => isBuiltInGame(g) || isValidGameSlug(g), "Geçersiz oyun."),
    title: z.string().trim().min(1, "Odaya bir başlık yaz.").max(80, "Başlık en fazla 80 karakter olabilir."),
    value: z.string(),
    gamertag: z.string().optional(),
  })
  .transform((input, ctx) => {
    const typedTag = input.game === "minecraft" ? (input.gamertag ?? "").trim() : "";
    const gamertag = typedTag ? parseGamertag(typedTag) : null;
    if (typedTag && !gamertag) {
      ctx.addIssue({ code: "custom", message: "Microsoft oyuncu etiketi en fazla 15 harf ve rakamdan oluşur." });
      return z.NEVER;
    }
    if (gamertag && !input.value.trim()) return { game: input.game, title: input.title, target: "", gamertag };
    if (isInfoGame(input.game) && !input.value.trim()) return { game: input.game, title: input.title, target: "", gamertag };
    const builtIn = isBuiltInGame(input.game) ? input.game : null;
    const target = builtIn ? parseRoomTarget(builtIn, input.value) : (input.value.trim().replace(/\s+/g, " ").length <= 120 ? input.value.trim().replace(/\s+/g, " ") : null);
    if (!target) {
      ctx.addIssue({ code: "custom", message: builtIn ? ROOM_ERRORS[builtIn] : INFO_ERROR });
      return z.NEVER;
    }
    return { game: input.game, title: input.title, target, gamertag };
  })
  .transform((input, ctx) => {
    const typedTag = input.game === "minecraft" ? (input.gamertag ?? "").trim() : "";
    const gamertag = typedTag ? parseGamertag(typedTag) : null;
    if (typedTag && !gamertag) {
      ctx.addIssue({ code: "custom", message: "Microsoft oyuncu etiketi en fazla 15 harf ve rakamdan oluşur." });
      return z.NEVER;
    }
    // A Minecraft room may be joined through the host's Microsoft account alone.
    if (gamertag && !input.value.trim()) return { game: input.game, title: input.title, target: "", gamertag };
    // Free-text games may open a chat-and-voice room with no join info.
    if (isInfoGame(input.game) && !input.value.trim()) return { game: input.game, title: input.title, target: "", gamertag };
    const target = parseRoomTarget(input.game, input.value);
    if (!target) {
      ctx.addIssue({ code: "custom", message: ROOM_ERRORS[input.game] });
      return z.NEVER;
    }
    return { game: input.game, title: input.title, target, gamertag };
  });

const INFO_ERROR = "Oda bilgisini yaz (en fazla 120 karakter).";
const ROOM_ERRORS: Record<RoomGame, string> = {
  brawl_stars: INFO_ERROR, cs2: INFO_ERROR, valorant: INFO_ERROR, lol: INFO_ERROR, pubg_mobile: INFO_ERROR, mobile_legends: INFO_ERROR, clash_royale: INFO_ERROR, irl: INFO_ERROR, gacha_life: INFO_ERROR, clash_of_clans: INFO_ERROR,
  minecraft: "Microsoft oyuncu etiketini ya da geçerli bir sunucu adresi yaz. Örnek: oyun.sunucum.com:19132",
  among_us: "Oda kodu 4 ya da 6 harf olmalı.",
  roblox: "Roblox’tan kopyaladığın paylaşım bağlantısını yapıştır (https://www.roblox.com/share?code=…).",
};

/** True for addresses that only work on the same network (home Wi-Fi). */
export function isLocalAddress(target: string): boolean {
  const host = target.split(":")[0] ?? "";
  return host === "localhost" || /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host.endsWith(".local");
}

/** Bedrock link that adds the server to the player's server list. */
export function minecraftJoinUrl(title: string, target: string): string {
  return `minecraft://?addExternalServer=${encodeURIComponent(title.replace(/\|/g, " "))}|${target}`;
}

/** App links that open an installed game on the phone (Steam for Counter-Strike 2). Games without a known link are left out. */
const APP_LINKS: Partial<Record<RoomGame, string>> = {
  brawl_stars: "brawlstars://",
  clash_royale: "clashroyale://",
  clash_of_clans: "clashofclans://",
  cs2: "steam://rungameid/730",
};

/** What "Oyuna katıl" opens: the room's own link or address when it has one, the game itself otherwise; null when the game has no link to open. */
export function gameLaunchUrl(room: { game: string; title: string; target: string }): string | null {
  const game = ROOM_GAMES.find((g) => g === room.game);
  if (!game) return null;
  if (game === "minecraft") return room.target ? minecraftJoinUrl(room.title, room.target) : "minecraft://";
  if (game === "roblox") return room.target ? robloxUrl(room.target) : "roblox://";
  return (isInfoGame(game) ? roomInfoLink(room.target) : null) ?? APP_LINKS[game] ?? null;
}

/** Opens a stored Roblox target: a share link (share:code:type) or an older map id. */
export function robloxUrl(target: string): string {
  const share = /^share:([A-Za-z0-9]{6,64}):([A-Za-z]{1,40})$/.exec(target);
  if (share) return `https://www.roblox.com/share?code=${share[1]}&type=${share[2]}`;
  return `https://www.roblox.com/games/${target}`;
}

/** Cleans a Microsoft (Xbox) gamertag, or null when it cannot be one. */
export function parseGamertag(value: string): string | null {
  const tag = value.trim().replace(/\s+/g, " ");
  return /^[\p{L}\p{N}][\p{L}\p{N} ]{0,14}(#\d{1,5})?$/u.test(tag) ? tag : null;
}

/** The player's Xbox profile page, where a signed-in visitor can add them as a friend. */
export function xboxProfileUrl(gamertag: string): string {
  return `https://www.xbox.com/play/user/${encodeURIComponent(gamertag)}`;
}

/** The games hub key for "every game". */
export const ALL_GAMES = "tumu";

/** The post tag (a name from the games list) that belongs to a room game. */
export function roomGameTag(game: RoomGame): string {
  return game === "cs2" ? "Counter-Strike 2" : game === "lol" ? "League of Legends" : ROOM_COPY[game].label;
}

/** The open room shown behind the "Tümü" header: the most popular one, the newest on a tie. */
export function topRoom<T extends { popularity: number; created_at: string }>(rooms: T[]): T | null {
  return rooms.reduce<T | null>((best, room) => (!best || room.popularity > best.popularity || (room.popularity === best.popularity && room.created_at > best.created_at) ? room : best), null);
}
export interface DynamicGame {
  slug: string;
  label: string;
  package_name: string | null;
  icon_path: string | null;
}

export function isValidGameSlug(value: string): boolean {
  return /^[a-z0-9][a-z0-9_]{1,59}$/.test(value);
}

export function isBuiltInGame(value: string): value is RoomGame {
  return (ROOM_GAMES as readonly string[]).includes(value);
}
