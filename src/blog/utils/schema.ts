import type { Article } from "@/blog/types";
import { mediaUrl } from "@/blog/utils/media";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";

export const blogArticleSchema = (a: Article) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: a.title,
  description: a.metaDescription || a.summary,
  mainEntityOfPage: `${SITE_URL}/blog/${a.language}/${a.slug}`,
  inLanguage: a.language === "tl" ? "ta-Latn" : "en",
  datePublished: a.publishedAt,
  dateModified: a.updatedAt,
  image: a.ogImage ? mediaUrl(a.ogImage.path) : DEFAULT_OG_IMAGE,
  ...(a.category ? { articleSection: a.category.name } : {}),
  author: a.author
    ? { "@type": "Person", name: a.author, url: `${SITE_URL}/blog/about` }
    : { "@id": `${SITE_URL}/#organization` },
  publisher: { "@id": `${SITE_URL}/#organization` },
});
