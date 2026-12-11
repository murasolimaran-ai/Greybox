import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { LegacyArticle } from "@/blog/legacy/LegacyArticle";
import { getArticle as findArticle } from "@/blog/server/public.functions";
import { getArticle } from "@/lib/blog";
import { articleSchema, breadcrumbSchema, seoHead } from "@/lib/seo";

// Old article links: /blog/<slug> now live at /blog/en/<slug>.
export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const result = await findArticle({ data: { lang: "en", slug: params.slug.slice(0, 140) } });
    if (result.kind === "article") {
      throw redirect({ to: "/blog/en/$slug", params, statusCode: 301 });
    }
    if (result.kind === "redirect") throw redirect({ href: result.to, statusCode: 301 });

    // Only while Supabase is unavailable: show the original page.
    const article = result.kind === "unavailable" ? getArticle(params.slug) : undefined;
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { article } = loaderData;
    const path = `/blog/${article.slug}`;
    return seoHead({
      title: article.seoTitle,
      description: article.description,
      path,
      type: "article",
      jsonLd: [
        articleSchema({
          headline: article.title,
          description: article.description,
          path,
          datePublished: article.published,
          dateModified: article.updated,
        }),
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: article.title, path },
        ]),
      ],
    });
  },
  component: ArticlePage,
});

function ArticlePage() {
  const { article } = Route.useLoaderData();
  return <LegacyArticle article={article} />;
}
