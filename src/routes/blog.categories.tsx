import { createFileRoute, Link } from "@tanstack/react-router";

import { CategoryIcon } from "@/blog/components/icons";
import { BlogLayout, langSearch, useSite } from "@/blog/layouts/BlogLayout";
import { blogHead, PUBLIC_CACHE } from "@/blog/utils/head";

export const Route = createFileRoute("/blog/categories")({
  head: () =>
    blogHead({
      title: "Categories | GreyBox Blog",
      description: "Browse GreyBox Blog articles by category.",
      path: "/blog/categories",
    }),
  headers: () => PUBLIC_CACHE,
  component: Page,
});

function Page() {
  const lang = (Route.useSearch() as { lang?: "tl" }).lang ?? "en";
  const categories = useSite().categories.filter((c) => c.count > 0);
  return (
    <BlogLayout lang={lang}>
      <h1 className="gb-h1">Categories</h1>
      {categories.length ? (
        <div className="gb-cats">
          {categories.map((c) => (
            <Link
              key={c.slug}
              to="/blog/category/$slug"
              params={{ slug: c.slug }}
              search={langSearch(lang)}
            >
              <span className="gb-tile">
                <CategoryIcon name={c.icon} size={24} />
              </span>
              <span>
                <strong>{c.name}</strong>
                <span className="gb-small">
                  {c.count} {c.count === 1 ? "article" : "articles"}
                </span>
                {c.description && <span className="gb-small">{c.description}</span>}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="gb-empty gb-section">Categories appear here once articles are published.</p>
      )}
    </BlogLayout>
  );
}
