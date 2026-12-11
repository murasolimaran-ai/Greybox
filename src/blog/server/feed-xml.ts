/** Builds the sitemap and RSS text. No database or server code, so it can be tested. */

export type SitemapData = {
  articles: { language: string; slug: string; updatedAt: string; canonicalUrl?: string }[];
  categories: string[];
  categoryDates?: Record<string, string>;
};

export type FeedItem = {
  id: string;
  language: "en" | "tl";
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  updatedAt: string;
  category: string | null;
  canonicalUrl: string;
  image: string | null;
  author: string | null;
};

export type Page = { path: string; updatedAt?: string | undefined };

/** Characters XML cannot hold are dropped; the rest is escaped. */
export const xml = (value: string) =>
  value
    .replace(/[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

const iso = (value: string | undefined) => {
  const time = value ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? null : new Date(time).toISOString().replace(/\.\d{3}Z$/, "Z");
};

const newest = (dates: (string | undefined)[]) =>
  dates
    .filter((d): d is string => Boolean(d))
    .sort((a, b) => Date.parse(a) - Date.parse(b))
    .at(-1);

const HEADER = `<?xml version="1.0" encoding="UTF-8"?>\n`;

/**
 * Every address search engines should know, once each.
 * `portfolio` pages carry their own dates; blog dates come from the database.
 */
export function buildSitemap(site: string, portfolio: Page[], data: SitemapData | null) {
  const pages: Page[] = [...portfolio];
  if (data) {
    const all = newest(data.articles.map((a) => a.updatedAt));
    const inLanguage = (lang: string) =>
      newest(data.articles.filter((a) => a.language === lang).map((a) => a.updatedAt));
    pages.push(
      { path: "/blog", updatedAt: all },
      { path: "/blog/en", updatedAt: inLanguage("en") },
      { path: "/blog/tl", updatedAt: inLanguage("tl") },
      { path: "/blog/categories", updatedAt: all },
      { path: "/blog/about" },
      ...data.categories.map((slug) => ({
        path: `/blog/category/${slug}`,
        updatedAt: data.categoryDates?.[slug],
      })),
      // A page whose canonical address is elsewhere does not belong here.
      ...data.articles
        .filter((a) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug))
        .filter((a) => !a.canonicalUrl || a.canonicalUrl === `${site}/blog/${a.language}/${a.slug}`)
        .map((a) => ({ path: `/blog/${a.language}/${a.slug}`, updatedAt: a.updatedAt })),
    );
  } else if (!pages.some((p) => p.path === "/blog")) {
    pages.push({ path: "/blog" });
  }
  const unique = [...new Map(pages.map((p) => [p.path, p])).values()];
  const urls = unique.map(({ path, updatedAt }) => {
    const at = iso(updatedAt);
    return `  <url><loc>${xml(site + (path === "/" ? "/" : path))}</loc>${
      at ? `<lastmod>${at}</lastmod>` : ""
    }</url>`;
  });
  return `${HEADER}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
    "\n",
  )}\n</urlset>\n`;
}

const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
};

export function buildRss(site: string, items: FeedItem[], imageUrl: (path: string) => string) {
  const entries = [...items]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .map((item) => {
      const link = item.canonicalUrl || `${site}/blog/${item.language}/${item.slug}`;
      const type = IMAGE_TYPES[item.image?.split(".").pop()?.toLowerCase() ?? ""];
      return [
        "  <item>",
        `    <title>${xml(item.title)}</title>`,
        `    <link>${xml(link)}</link>`,
        // Stays the same when the address or the text changes.
        `    <guid isPermaLink="false">urn:uuid:${xml(item.id)}</guid>`,
        `    <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>`,
        `    <atom:updated>${iso(item.updatedAt) ?? iso(item.publishedAt)}</atom:updated>`,
        `    <description>${xml(item.summary.trim())}</description>`,
        item.author ? `    <dc:creator>${xml(item.author)}</dc:creator>` : "",
        item.category ? `    <category>${xml(item.category)}</category>` : "",
        // Tanglish is Tamil written in English letters.
        `    <dc:language>${item.language === "tl" ? "ta-Latn" : "en"}</dc:language>`,
        item.image
          ? `    <media:content url="${xml(imageUrl(item.image))}" medium="image"${
              type ? ` type="${type}"` : ""
            } />`
          : "",
        "  </item>",
      ]
        .filter(Boolean)
        .join("\n");
    });
  const built = newest(items.map((i) => i.updatedAt));
  return [
    `${HEADER}<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">`,
    "<channel>",
    "  <title>GreyBox Blog</title>",
    `  <link>${site}/blog</link>`,
    "  <description>Technology, AI and development articles from GreyBox.</description>",
    "  <language>en</language>",
    `  <atom:link href="${site}/blog/rss.xml" rel="self" type="application/rss+xml" />`,
    built ? `  <lastBuildDate>${new Date(built).toUTCString()}</lastBuildDate>` : "",
    ...entries,
    "</channel>",
    "</rss>",
    "",
  ]
    .filter((line, i, all) => line !== "" || i === all.length - 1)
    .join("\n");
}
