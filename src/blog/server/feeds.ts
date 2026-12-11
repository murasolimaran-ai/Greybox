import { isConfigured } from "@/blog/config/env";
import type { ArticleList } from "@/blog/types";
import { SITE_URL } from "@/lib/seo";
import { publicClient } from "./supabase.server";

const xml = (value: string) => value.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

const respond = (body: string, type: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, {
    headers: {
      "content-type": `${type}; charset=utf-8`,
      "cache-control": "public, max-age=0, s-maxage=300",
    },
  });

type Sitemap = {
  articles: { language: string; slug: string; updatedAt: string; canonicalUrl?: string }[];
  categories: string[];
};

/** Published, indexable pages only. */
export async function sitemapResponse() {
  let data: Sitemap = { articles: [], categories: [] };
  if (isConfigured) {
    const result = await publicClient().rpc("blog_sitemap");
    if (result.error) return new Response("Sitemap unavailable", { status: 503 });
    data = result.data as Sitemap;
  }
  const url = (path: string, updated?: string) =>
    `  <url><loc>${xml(SITE_URL + path)}</loc>${
      updated ? `<lastmod>${updated.slice(0, 10)}</lastmod>` : ""
    }</url>`;
  // "/blog" itself is listed in the portfolio sitemap, so it is not repeated here.
  const urls = [
    ...(isConfigured ? [url("/blog/en"), url("/blog/tl"), url("/blog/about")] : []),
    ...data.categories.map((slug) => url(`/blog/category/${slug}`)),
    // A page whose canonical address is elsewhere does not belong in the sitemap.
    ...data.articles
      .filter(
        (a) => !a.canonicalUrl || a.canonicalUrl === `${SITE_URL}/blog/${a.language}/${a.slug}`,
      )
      .map((a) => url(`/blog/${a.language}/${a.slug}`, a.updatedAt)),
  ];
  return respond(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`,
    "application/xml",
  );
}

export async function rssResponse() {
  let items: ArticleList["items"] = [];
  if (isConfigured) {
    const result = await publicClient().rpc("blog_list", { p_size: 30 });
    if (result.error) return new Response("Feed unavailable", { status: 503 });
    items = (result.data as ArticleList).items;
  }
  const entries = items.map((a) => {
    const link = xml(`${SITE_URL}/blog/${a.language}/${a.slug}`);
    return `  <item><title>${xml(a.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate><description>${xml(a.summary)}</description></item>`;
  });
  return respond(
    `<rss version="2.0"><channel>\n  <title>GreyBox Blog</title>\n  <link>${SITE_URL}/blog</link>\n  <description>Articles from GreyBox</description>\n${entries.join("\n")}\n</channel></rss>`,
    "application/rss+xml",
  );
}
