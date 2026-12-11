import { isConfigured } from "@/blog/config/env";
import { PUBLIC_CACHE } from "@/blog/utils/head";
import { mediaUrl } from "@/blog/utils/media";
import { projects } from "@/lib/projects";
import { SITE_URL } from "@/lib/seo";
import { servicePages } from "@/lib/services-content";
import { buildRss, buildSitemap, type FeedItem, type Page, type SitemapData } from "./feed-xml";
import { publicClient } from "./supabase.server";

const respond = (body: string, type: string) =>
  new Response(body, {
    // Made from the database each time; the CDN keeps it for about a minute.
    headers: { "content-type": `${type}; charset=utf-8`, ...PUBLIC_CACHE },
  });

const unavailable = (what: string) =>
  new Response(`${what} unavailable`, { status: 503, headers: { "cache-control": "no-store" } });

/** When the portfolio pages last changed. Raise this after editing them. */
const PORTFOLIO_UPDATED = "2026-12-10";

const portfolio = (): Page[] =>
  [
    "/",
    "/services",
    ...servicePages.map((s) => `/services/${s.slug}`),
    "/work",
    "/about",
    "/contact",
    ...projects.map((p) => `/projects/${p.slug}`),
    "/privacy-policy",
    "/terms-and-conditions",
  ].map((path) => ({ path, updatedAt: PORTFOLIO_UPDATED }));

/** The one sitemap for the whole site. Published, indexable pages only. */
export async function sitemapResponse() {
  let data: SitemapData | null = null;
  if (isConfigured) {
    const result = await publicClient().rpc("blog_sitemap");
    // An error is better than a sitemap that looks like the blog was removed.
    if (result.error) return unavailable("Sitemap");
    data = result.data as SitemapData;
  }
  return respond(buildSitemap(SITE_URL, portfolio(), data), "application/xml");
}

export async function rssResponse() {
  let items: FeedItem[] = [];
  if (isConfigured) {
    const result = await publicClient().rpc("blog_feed", { p_limit: 50 });
    if (result.error) return unavailable("Feed");
    items = result.data as FeedItem[];
  }
  return respond(buildRss(SITE_URL, items, mediaUrl), "application/rss+xml");
}
