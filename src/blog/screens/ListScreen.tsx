import { Link } from "@tanstack/react-router";

import { CardGrid } from "@/blog/components/ArticleCard";
import { SubscribeForm } from "@/blog/components/SubscribeForm";
import { BlogLayout } from "@/blog/layouts/BlogLayout";
import { LANGUAGE_NAMES, type ArticleList, type Category, type Language } from "@/blog/types";

export type ListSearch = { q?: string; page?: number };

export const parseListSearch = (search: Record<string, unknown>): ListSearch => {
  const q = typeof search["q"] === "string" ? search["q"].slice(0, 100) : "";
  const page = Math.floor(Number(search["page"]));
  return { ...(q ? { q } : {}), ...(page > 1 && page <= 500 ? { page } : {}) };
};

const PAGE_SIZE = 9;

export function ListScreen({
  data,
  lang,
  search,
  category,
}: {
  data: ArticleList & { categories: Category[] };
  lang: Language;
  search: ListSearch;
  category?: Category | undefined;
}) {
  const page = search.page ?? 1;
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const pageSearch = (n: number): ListSearch => ({
    ...(search.q ? { q: search.q } : {}),
    ...(n > 1 ? { page: n } : {}),
  });

  return (
    <BlogLayout lang={lang} q={search.q ?? ""}>
      <h1 className="gb-h1">{category ? category.name : `${LANGUAGE_NAMES[lang]} articles`}</h1>
      <p className="gb-lead">
        {category?.description ? `${category.description} ` : ""}
        {data.total} {data.total === 1 ? "article" : "articles"}
        {search.q ? ` matching “${search.q}”` : ""}
      </p>

      <nav className="gb-chips" aria-label="Filter by category" style={{ marginBlock: 24 }}>
        <Link to={`/blog/${lang}`} aria-current={!category}>
          All
        </Link>
        {data.categories
          .filter((c) => c.count > 0 || c.slug === category?.slug)
          .map((c) => (
            <Link
              key={c.slug}
              to="/blog/category/$slug"
              params={{ slug: c.slug }}
              search={lang === "en" ? {} : { lang }}
              aria-current={c.slug === category?.slug}
            >
              {c.name}
            </Link>
          ))}
      </nav>

      {data.items.length ? (
        <CardGrid cards={data.items} />
      ) : (
        <p className="gb-empty">
          Nothing found.{" "}
          <Link to={`/blog/${lang}`} className="gb-link">
            Show all articles
          </Link>
        </p>
      )}

      {pages > 1 && (
        <nav className="gb-pager" aria-label="Pages">
          {page > 1 && (
            <Link to="." search={pageSearch(page - 1) as never} className="gb-button">
              Newer
            </Link>
          )}
          <span className="gb-meta">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link to="." search={pageSearch(page + 1) as never} className="gb-button">
              Older
            </Link>
          )}
        </nav>
      )}

      <SubscribeForm
        key={`${lang}-${category?.slug ?? ""}`}
        lang={lang}
        source={category ? { type: "category", categorySlug: category.slug } : { type: "language" }}
      />
    </BlogLayout>
  );
}
