import { expect, it } from "vitest";

import { articleProblem, pollOptions, pollPercent, pollProblem } from "@/lib/post-kinds";

it("needs a question and two to four different options for a poll", () => {
  expect(pollProblem("", ["a", "b"])).toBe("Anket için bir soru yaz");
  expect(pollProblem("Hangisi?", ["a", "  "])).toBe("En az 2 seçenek yaz");
  expect(pollProblem("Hangisi?", ["a", "b", "c", "d", "e"])).toBe("En fazla 4 seçenek ekleyebilirsin");
  expect(pollProblem("Hangisi?", ["Evet", "evet"])).toBe("Aynı seçeneği iki kez yazamazsın");
  expect(pollProblem("Hangisi?", ["x".repeat(81), "b"])).toBe("Seçenekler en fazla 80 karakter olabilir");
  expect(pollProblem("Hangisi?", [" Minecraft ", "Roblox", ""])).toBeNull();
  expect(pollOptions([" Minecraft ", "Roblox", ""])).toEqual(["Minecraft", "Roblox"]);
});

it("needs a title and a body of at most 10,000 characters for an article", () => {
  expect(articleProblem(" ", "metin")).toBe("Makaleye bir başlık yaz");
  expect(articleProblem("x".repeat(121), "metin")).toBe("Başlık en fazla 120 karakter olabilir");
  expect(articleProblem("Başlık", "  ")).toBe("Makalenin metnini yaz");
  expect(articleProblem("Başlık", "x".repeat(10_001))).toBe("Makale en fazla 10.000 karakter olabilir");
  expect(articleProblem("Başlık", "x".repeat(10_000))).toBeNull();
});

it("shows each poll option's share as a whole percentage", () => {
  expect(pollPercent(0, 0)).toBe(0);
  expect(pollPercent(1, 3)).toBe(33);
  expect(pollPercent(3, 3)).toBe(100);
});
