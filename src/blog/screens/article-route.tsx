import { Link, notFound, redirect } from "@tanstack/react-router";

import { BlogLayout } from "@/blog/layouts/BlogLayout";
import { BlogNotFound } from "@/blog/screens/ErrorScreens";
import { getArticle } from "@/blog/server/public.functions";
import { LANGUAGE_NAMES, type Article, type Language } from "@/blog/types";
import { blogHead, languageAlternates } from "@/blog/utils/head";
import { mediaUrl } from "@/blog/utils/media";
import { blogArticleSchema } from "@/blog/utils/schema";
import { breadcrumbSchema, SITE_URL } from "@/lib/seo";

type Other = { language: Language; slug: string } | null;

export async function loadArticle(lang: Language, slug: string) {
  const result = await getArticle({ data: { lang, slug } });
  if (result.kind === "article") return { article: result.article };
  if (result.kind === "redirect") throw redirect({ href: result.to, statusCode: 301 });
  if (result.kind === "unavailable") throw redirect({ to: "/blog" });
  throw notFound({ data: { other: result.other } });
}

export function articleHead(article: Article) {
  const path = `/blog/${article.language}/${article.slug}`;
  return blogHead({
    title: article.seoTitle || article.title,
    description: article.metaDescription || article.summary,
    path,
    type: "article",
    noindex: article.noindex,
    alternates: languageAlternates(article),
    ...(article.canonicalUrl ? { canonical: article.canonicalUrl } : {}),
    ...(article.ogImage ? { image: mediaUrl(article.ogImage.path) } : {}),
    jsonLd: [
      blogArticleSchema(article),
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
        ...(article.category
          ? [{ name: article.category.name, path: `/blog/category/${article.category.slug}` }]
          : []),
        { name: article.title, path },
      ]),
    ],
  });
}

export const articleUrl = (article: Article) =>
  `${SITE_URL}/blog/${article.language}/${article.slug}`;

export function ArticleMissing({ lang, data }: { lang: Language; data?: unknown }) {
  const other = (data as { data?: { other?: Other } } | undefined)?.data?.other;
  // No other version either: the address is simply wrong.
  if (!other) return <BlogNotFound />;
  return (
    <BlogLayout lang={lang}>
      <div className="gb-empty">
        <h1 className="gb-h2">This article is not available in {LANGUAGE_NAMES[lang]}</h1>
        <p>
          <Link
            to={`/blog/${other.language}/$slug`}
            params={{ slug: other.slug }}
            className="gb-link"
          >
            Read it in {LANGUAGE_NAMES[other.language]}
          </Link>
        </p>
        <p style={{ marginTop: 12 }}>
          <Link to={`/blog/${lang}`} className="gb-link">
            Back to Articles
          </Link>
        </p>
      </div>
    </BlogLayout>
  );
}
