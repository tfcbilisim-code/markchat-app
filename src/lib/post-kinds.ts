/** Rules for what a post may carry; the database enforces the same limits. */
export const POST_PHOTO_MAX = 4;
export const POLL_OPTION_MIN = 2;
export const POLL_OPTION_MAX = 4;
export const POLL_OPTION_LENGTH = 80;
export const ARTICLE_TITLE_MAX = 120;
export const ARTICLE_MAX = 10_000;
export const POST_MAX = 1000;

/** The options a poll is published with: trimmed, blanks dropped. */
export function pollOptions(raw: string[]): string[] {
  return raw.map((option) => option.trim()).filter(Boolean);
}

/** Why a poll cannot be published, or null when it can. */
export function pollProblem(question: string, raw: string[]): string | null {
  const options = pollOptions(raw);
  if (!question.trim()) return "Anket için bir soru yaz";
  if (options.length < POLL_OPTION_MIN) return "En az 2 seçenek yaz";
  if (options.length > POLL_OPTION_MAX) return "En fazla 4 seçenek ekleyebilirsin";
  if (options.some((option) => option.length > POLL_OPTION_LENGTH)) return "Seçenekler en fazla 80 karakter olabilir";
  if (new Set(options.map((option) => option.toLocaleLowerCase("tr"))).size !== options.length) return "Aynı seçeneği iki kez yazamazsın";
  return null;
}

/** Why an article cannot be published, or null when it can. */
export function articleProblem(title: string, body: string): string | null {
  if (!title.trim()) return "Makaleye bir başlık yaz";
  if (title.trim().length > ARTICLE_TITLE_MAX) return "Başlık en fazla 120 karakter olabilir";
  if (!body.trim()) return "Makalenin metnini yaz";
  if (body.length > ARTICLE_MAX) return "Makale en fazla 10.000 karakter olabilir";
  return null;
}

/** Share of the votes an option has, as a whole percentage. */
export function pollPercent(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}
