/** Why a jeton gift cannot be sent, or null when it can. The database enforces the same rules. */
export function giftProblem(amount: number, balance: number, mutual: boolean): string | null {
  if (!mutual) return "Jeton hediye etmek için karşılıklı takipleşmelisiniz";
  if (!Number.isInteger(amount) || amount < 1) return "En az 1 jeton gönderebilirsin";
  if (amount > balance) return "Yeterli jetonun yok";
  return null;
}
