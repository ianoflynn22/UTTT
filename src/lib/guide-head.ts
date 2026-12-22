/** Standard head() for a guide page: title, description, canonical, Open Graph and optional JSON-LD. */
export function guideHead(path: string, title: string, description: string, jsonLd: object[] = []) {
  const url = `https://utttplus.com${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { property: "og:image", content: "https://utttplus.com/og-image.png" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: jsonLd.map((j) => ({
      type: "application/ld+json",
      children: JSON.stringify({ "@context": "https://schema.org", ...j }),
    })),
  };
}
