import { describe, expect, it } from "vitest";
import { mixDiscover } from "@/lib/discover";
import { isLocalAddress, minecraftJoinUrl, ROOM_GAMES, roomGameTag, roomGiftProblem, roomInfoLink, roomPopularity, startsVoiceLink, topRoom, VOICE_LIMIT, parseGamertag, parseRoomTarget, robloxUrl, roomShareSchema, xboxProfileUrl } from "@/lib/game-rooms";

describe("game rooms", () => {
  it("accepts a Minecraft server address and defaults the Bedrock port", () => {
    expect(parseRoomTarget("minecraft", "Play.Example.com")).toBe("play.example.com:19132");
    expect(parseRoomTarget("minecraft", "192.168.1.20:25565")).toBe("192.168.1.20:25565");
    for (const bad of ["", "host:0", "host:70000", "host:abc", "a b c", "evil|host", "http://x.com", "a..b"]) expect(parseRoomTarget("minecraft", bad)).toBeNull();
  });
  it("accepts 4 or 6 letter Among Us codes only", () => {
    expect(parseRoomTarget("among_us", " abc def ")).toBe("ABCDEF");
    expect(parseRoomTarget("among_us", "qwer")).toBe("QWER");
    for (const bad of ["ABCDE", "ABC1EF", "ABCDEFG"]) expect(parseRoomTarget("among_us", bad)).toBeNull();
  });
  it("accepts only Roblox map page links and keeps the map number", () => {
    expect(parseRoomTarget("roblox", "https://www.roblox.com/games/920587237/Adopt-Me")).toBe("920587237");
    expect(parseRoomTarget("roblox", "roblox.com/tr/games/920587237")).toBe("920587237");
    for (const bad of ["http://www.roblox.com/games/1", "https://www.roblox.com.evil.test/games/1", "https://www.roblox.com/users/1/profile", "https://www.roblox.com/games/abc", "javascript:alert(1)"]) expect(parseRoomTarget("roblox", bad)).toBeNull();
    expect(robloxUrl("920587237")).toBe("https://www.roblox.com/games/920587237");
  });
  it("lets the host pick any listed game and keeps its room info as one line", () => {
    expect(ROOM_GAMES).toEqual(["minecraft", "brawl_stars", "cs2", "valorant", "lol", "roblox", "among_us", "pubg_mobile", "mobile_legends", "clash_royale", "clash_of_clans", "gacha_life", "irl"]);
    expect(roomShareSchema.parse({ game: "valorant", title: "Dereceli", value: "  Mark   Chat#TR1 " })).toEqual({ game: "valorant", title: "Dereceli", target: "Mark Chat#TR1", gamertag: null });
    expect(parseRoomTarget("brawl_stars", "x".repeat(121))).toBeNull();
    expect(roomShareSchema.parse({ game: "irl", title: "Sohbet", value: " " })).toEqual({ game: "irl", title: "Sohbet", target: "", gamertag: null });
    expect(roomShareSchema.safeParse({ game: "among_us", title: "Gel", value: "" }).success).toBe(false);
    expect(roomInfoLink("https://link.brawlstars.com/invite/gameroom/tr?tag=ABC")).toBe("https://link.brawlstars.com/invite/gameroom/tr?tag=ABC");
    for (const bad of ["http://x.test", "javascript:alert(1)", "Kod: https://x.test", "ABC123"]) expect(roomInfoLink(bad)).toBeNull();
  });
  it("seats five speakers and lets the smaller id start each voice link", () => {
    expect(VOICE_LIMIT).toBe(5);
    expect(startsVoiceLink("a", "b")).toBe(true);
    expect(startsVoiceLink("b", "a")).toBe(false);
  });
  it("grows popularity with every visitor and gifted jeton", () => {
    expect(roomPopularity(0, 0)).toBe(0);
    expect(roomPopularity(33, 0)).toBe(3300);
    expect(roomPopularity(34, 250)).toBeGreaterThan(roomPopularity(33, 250));
    expect(roomPopularity(2, 250)).toBe(450);
  });
  it("lets anyone but the host gift what their balance covers", () => {
    expect(roomGiftProblem(50, 100, false)).toBeNull();
    expect(roomGiftProblem(50, 100, true)).toBe("Kendi odana hediye gönderemezsin");
    expect(roomGiftProblem(0, 100, false)).toBe("En az 1 jeton gönderebilirsin");
    expect(roomGiftProblem(101, 100, false)).toBe("Yeterli jetonun yok");
    expect(roomGiftProblem(100_001, 1_000_000, false)).toBe("Tek seferde en fazla 100.000 jeton gönderebilirsin");
  });
  it("tags posts with the game's full name and shows the most popular room behind Tümü", () => {
    expect(roomGameTag("cs2")).toBe("Counter-Strike 2");
    expect(roomGameTag("lol")).toBe("League of Legends");
    expect(roomGameTag("minecraft")).toBe("Minecraft");
    expect(topRoom([])).toBeNull();
    const rooms = [{ id: "a", popularity: 100, created_at: "2026-12-15T10:00:00Z" }, { id: "b", popularity: 450, created_at: "2026-12-15T09:00:00Z" }, { id: "c", popularity: 450, created_at: "2026-12-15T11:00:00Z" }];
    expect(topRoom(rooms)?.id).toBe("c");
  });
  it("requires a title and reports a wrong address", () => {
    expect(roomShareSchema.safeParse({ game: "among_us", title: " ", value: "ABCDEF" }).success).toBe(false);
    expect(roomShareSchema.safeParse({ game: "among_us", title: "Gel", value: "12" }).success).toBe(false);
    expect(roomShareSchema.parse({ game: "minecraft", title: " Hayatta kalma ", value: "mc.test.net" })).toEqual({ game: "minecraft", title: "Hayatta kalma", target: "mc.test.net:19132", gamertag: null });
  });
  it("opens a Minecraft room with a Microsoft gamertag alone, and only Minecraft keeps one", () => {
    expect(roomShareSchema.parse({ game: "minecraft", title: "Gel", value: "", gamertag: "  Mark  Chat 7 " })).toEqual({ game: "minecraft", title: "Gel", target: "", gamertag: "Mark Chat 7" });
    expect(roomShareSchema.parse({ game: "minecraft", title: "Gel", value: "mc.test.net", gamertag: "Oyuncu#1234" })).toEqual({ game: "minecraft", title: "Gel", target: "mc.test.net:19132", gamertag: "Oyuncu#1234" });
    expect(roomShareSchema.safeParse({ game: "minecraft", title: "Gel", value: "", gamertag: "" }).success).toBe(false);
    expect(roomShareSchema.safeParse({ game: "minecraft", title: "Gel", value: "mc.test.net", gamertag: "a/b?c" }).success).toBe(false);
    expect(roomShareSchema.parse({ game: "among_us", title: "Gel", value: "ABCDEF", gamertag: "Oyuncu" }).gamertag).toBeNull();
    for (const bad of ["", "abcdefghijklmnop", "a/b", "x#abc", " "]) expect(parseGamertag(bad)).toBeNull();
    expect(xboxProfileUrl("Mark Chat#12")).toBe("https://www.xbox.com/play/user/Mark%20Chat%2312");
  });
  it("marks home-network addresses and builds the Minecraft join link", () => {
    expect(isLocalAddress("192.168.1.20:19132")).toBe(true);
    expect(isLocalAddress("172.20.0.4:19132")).toBe(true);
    expect(isLocalAddress("play.example.com:19132")).toBe(false);
    expect(minecraftJoinUrl("Benim | dünyam", "mc.test.net:19132")).toBe("minecraft://?addExternalServer=Benim%20%20%20d%C3%BCnyam|mc.test.net:19132");
  });
});

describe("discover mix", () => {
  it("puts one other item after every two posts, taking kinds in turn, and loses nothing", () => {
    expect(mixDiscover(["p1", "p2", "p3", "p4", "p5"], [["s1", "s2"], ["r1"], [], ["u1"]])).toEqual(["p1", "p2", "s1", "p3", "p4", "r1", "p5", "u1", "s2"]);
  });
  it("still shows the other items when there are no posts", () => {
    expect(mixDiscover([], [["s1"], ["r1"]])).toEqual(["s1", "r1"]);
  });
});
