import { expect, it } from "vitest";
import { PLAYER_AVATARS, playerAvatarUrl } from "@/lib/player-avatars";
it("offers five distinct gamer portraits", () => {
  expect(PLAYER_AVATARS).toHaveLength(5);
  expect(new Set(PLAYER_AVATARS.map((p) => p.ref)).size).toBe(5);
  expect(new Set(PLAYER_AVATARS.map((p) => p.url)).size).toBe(5);
});
it("resolves only known preset references and leaves existing uploads alone", () => {
  expect(playerAvatarUrl(PLAYER_AVATARS[0].ref)).toBe(PLAYER_AVATARS[0].url);
  expect(playerAvatarUrl("preset:unknown")).toBeNull();
  expect(playerAvatarUrl("user/photo.jpg")).toBeNull();
  expect(playerAvatarUrl(null)).toBeNull();
});
