import { createFileRoute, Link } from "@tanstack/react-router";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { SiteLayout } from "@/components/site-layout";
import { articles } from "@/lib/blog";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

export const Route = createFileRoute("/blog/")({
  head: () =>
    seoHead({
      title: "Web Design & Development Guides | Greybox Blog",
      description:
        "Practical guides from Greybox on website costs, redesigns and landing pages, written for business owners planning a website.",
      path: "/blog",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ]),
      ],
    }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Breadcrumbs items={[{ name: "Home", to: "/" }, { name: "Blog" }]} />
        <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
          Web design and development guides for business owners
        </h1>
        <p className="mt-5 max-w-2xl text-bone-2">
          Plain-language answers to questions we hear when businesses plan a new website.
        </p>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {articles.map((a) => (
            <li key={a.slug} className="glass-panel rounded-xl p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-cobalt">
                {a.readingMinutes} min read
              </p>
              <h2 className="mt-3 text-xl font-semibold">
                <Link to="/blog/$slug" params={{ slug: a.slug }} className="hover:text-cobalt">
                  {a.title}
                </Link>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-bone-2">{a.description}</p>
            </li>
          ))}
        </ul>
      </section>
    </SiteLayout>
  );
}
