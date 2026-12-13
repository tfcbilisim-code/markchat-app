/** The wanted player count exactly as typed: any whole number from 1 to 999, never clamped to another value. */
export function parseSlots(text: string): number | null {
  if (!/^\d{1,3}$/.test(text.trim())) return null;
  const n = Number(text);
  return n >= 1 ? n : null;
}
