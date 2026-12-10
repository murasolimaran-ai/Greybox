import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { RichText } from "@/components/rich-text";
import { SiteLayout } from "@/components/site-layout";
import { getArticle } from "@/lib/blog";
import { articleSchema, breadcrumbSchema, seoHead } from "@/lib/seo";
import { getServicePage } from "@/lib/services-content";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const article = getArticle(params.slug);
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
  const services = article.relatedServices.map(getServicePage).filter((s) => s !== undefined);
  return (
    <SiteLayout>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <Breadcrumbs
          items={[{ name: "Home", to: "/" }, { name: "Blog", to: "/blog" }, { name: article.title }]}
        />
        <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          {article.title}
        </h1>
        <p className="mt-4 font-mono text-xs text-bone-2">
          By Greybox · <time dateTime={article.published}>{article.published}</time> ·{" "}
          {article.readingMinutes} min read
        </p>
        <div className="mt-8 space-y-5 leading-relaxed text-bone-2">
          {article.body.map((block, i) => {
            if (block.type === "h2")
              return (
                <h2 key={i} className="pt-4 text-2xl font-semibold tracking-tight text-bone">
                  {block.text}
                </h2>
              );
            if (block.type === "ul")
              return (
                <ul key={i} className="list-disc space-y-2 pl-6">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              );
            return (
              <p key={i}>
                <RichText text={block.text} />
              </p>
            );
          })}
        </div>
        <aside className="mt-12 border-t border-bone/10 pt-6">
          <h2 className="text-lg font-semibold">Related services</h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {services.map((s) => (
              <li key={s.slug}>
                <Link
                  to="/services/$slug"
                  params={{ slug: s.slug }}
                  className="inline-flex min-h-11 items-center rounded-xl border border-bone/15 px-4 text-sm transition hover:border-cobalt hover:text-cobalt"
                >
                  {s.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/contact"
                className="inline-flex min-h-11 items-center rounded-xl bg-cobalt px-4 text-sm font-medium text-ink"
              >
                Start a project
              </Link>
            </li>
          </ul>
        </aside>
      </article>
    </SiteLayout>
  );
}
