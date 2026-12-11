import blogCss from "@/blog/styles/blog.css?url";
import { seoHead, SITE_URL } from "@/lib/seo";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&display=swap";

/** Short CDN cache for public pages, so publishing shows up within a minute or two. */
export const PUBLIC_CACHE = {
  "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=60",
};

export function blogHead({
  noindex = false,
  canonical,
  ...page
}: Parameters<typeof seoHead>[0] & { noindex?: boolean; canonical?: string }) {
  const head = seoHead(page);
  return {
    meta: noindex
      ? head.meta.map((m) =>
          "name" in m && m.name === "robots" ? { name: "robots", content: "noindex,follow" } : m,
        )
      : head.meta,
    links: [
      canonical ? { rel: "canonical", href: canonical } : head.links[0]!,
      { rel: "stylesheet", href: blogCss },
      { rel: "stylesheet", href: FONTS },
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "GreyBox Blog",
        href: `${SITE_URL}/blog/rss.xml`,
      },
    ],
    scripts: head.scripts,
  };
}
