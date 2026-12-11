/** Channel names look like Discord's: lower-case, dashes instead of spaces, at most 40 characters. */
export function channelName(raw: string): string {
  return raw
    .toLocaleLowerCase("tr-TR")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9çğıöşü-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}
