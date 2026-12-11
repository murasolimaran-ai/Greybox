import blogCss from "@/blog/styles/blog.css?url";
import type { Article, Language } from "@/blog/types";
import { seoHead, SITE_URL } from "@/lib/seo";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Tamil:wght@600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&display=swap";

/** Styles and fonts, also needed by the loading, 404 and error screens. */
export const BLOG_STYLES = [
  { rel: "stylesheet", href: blogCss },
  { rel: "stylesheet", href: FONTS },
];

/** Error and "not found" answers are never kept by the CDN. */
export const cacheIfLoaded = ({ loaderData }: { loaderData?: unknown }): Record<string, string> =>
  loaderData ? PUBLIC_CACHE : { "cache-control": "no-store" };

/** Short CDN cache for public pages, so publishing shows up within a minute or two. */
export const PUBLIC_CACHE = {
  "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=60",
};

const HREFLANG: Record<Language, string> = { en: "en", tl: "ta-Latn" };

/**
 * hreflang links for an article that is published in both languages. None when
 * either version is hidden from search, or the original lives somewhere else.
 */
export function languageAlternates(
  article: Pick<Article, "language" | "slug" | "noindex" | "canonicalUrl" | "translations">,
) {
  const url = (page: { language: Language; slug: string }) =>
    `${SITE_URL}/blog/${page.language}/${page.slug}`;
  const other = article.translations.find(
    (t) => t.language !== article.language && t.noindex === false,
  );
  const elsewhere = article.canonicalUrl && article.canonicalUrl !== url(article);
  if (!other || article.noindex || elsewhere) return [];
  const [english, tanglish] = article.language === "en" ? [article, other] : [other, article];
  return [
    { rel: "alternate", hrefLang: HREFLANG.en, href: url(english) },
    { rel: "alternate", hrefLang: HREFLANG.tl, href: url(tanglish) },
    { rel: "alternate", hrefLang: "x-default", href: url(english) },
  ];
}

export function blogHead({
  noindex = false,
  canonical,
  alternates = [],
  ...page
}: Parameters<typeof seoHead>[0] & {
  noindex?: boolean;
  canonical?: string;
  alternates?: ReturnType<typeof languageAlternates>;
}) {
  const head = seoHead(page);
  return {
    meta: noindex
      ? head.meta.map((m) =>
          "name" in m && m.name === "robots" ? { name: "robots", content: "noindex,follow" } : m,
        )
      : head.meta,
    links: [
      canonical ? { rel: "canonical", href: canonical } : head.links[0]!,
      ...alternates,
      ...BLOG_STYLES,
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "GreyBox Blog RSS Feed",
        href: `${SITE_URL}/blog/rss.xml`,
      },
    ],
    scripts: head.scripts,
  };
}
