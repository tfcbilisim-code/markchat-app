/** Standard head() meta for a signed-in page. */
export function pageHead(title: string, description: string) {
  const full = `${title} — MarkChat`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
