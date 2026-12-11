import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";

import { ArticleRow, CardGrid } from "@/blog/components/ArticleCard";
import { CategoryIcon } from "@/blog/components/icons";
import { SubscribeForm } from "@/blog/components/SubscribeForm";
import { BlogLayout, homeSearch, langSearch } from "@/blog/layouts/BlogLayout";
import type { CategoryPage, Language } from "@/blog/types";
import { mediaUrl } from "@/blog/utils/media";

export type CategorySort = "all" | "latest" | "popular";

const PAGE_SIZE = 8;

export function CategoryScreen({
  data,
  lang,
  sort,
  page,
}: {
  data: CategoryPage;
  lang: Language;
  sort: CategorySort;
  page: number;
}) {
  const { category, pinned, items, total } = data;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const search = (nextSort: CategorySort, nextPage = 1) => ({
    ...langSearch(lang),
    ...(nextSort === "all" ? {} : { sort: nextSort }),
    ...(nextPage > 1 ? { page: nextPage } : {}),
  });
  const tabs: [CategorySort, string][] = [
    ["all", `All Articles (${category.count})`],
    ["latest", "Latest"],
    ["popular", "Popular"],
  ];

  return (
    <BlogLayout lang={lang}>
      <nav className="gb-crumbs" aria-label="Breadcrumb">
        <Link to="/blog" search={homeSearch(lang)}>
          Home
        </Link>
        <span aria-hidden>›</span>
        <Link to="/blog/categories" search={langSearch(lang)}>
          Categories
        </Link>
        <span aria-hidden>›</span>
        <span aria-current="page">{category.name}</span>
      </nav>

      <header className="gb-cat-head">
        <span className="gb-tile">
          {category.imagePath ? (
            <img src={mediaUrl(category.imagePath)} alt="" width="76" height="76" />
          ) : (
            <CategoryIcon name={category.icon} size={34} />
          )}
        </span>
        <div>
          <h1>{category.name}</h1>
          {category.description && <p>{category.description}</p>}
        </div>
        {/* Following means the email newsletter at the end of this page. */}
        <a href="#subscribe" className="gb-button gb-button-primary">
          <Bell size={16} aria-hidden /> Follow
        </a>
      </header>

      <nav className="gb-chips" aria-label="Order">
        {tabs.map(([key, label]) => (
          <Link
            key={key}
            to="/blog/category/$slug"
            params={{ slug: category.slug }}
            search={search(key)}
            resetScroll={false}
            data-on={sort === key || undefined}
          >
            {label}
          </Link>
        ))}
      </nav>

      {category.count === 0 && (
        <div className="gb-empty gb-section">
          <p>No articles are available in this category yet.</p>
          <Link to="/blog/categories" search={langSearch(lang)} className="gb-button">
            Browse All Categories
          </Link>
        </div>
      )}

      {sort === "all" && page === 1 && pinned.length > 0 && (
        <section className="gb-block" aria-label={`Selected ${category.name} articles`}>
          <CardGrid cards={pinned} />
        </section>
      )}

      {items.length > 0 && (
        <section className="gb-block">
          <h2 className="gb-h2">{sort === "popular" ? "Popular Articles" : "Latest Articles"}</h2>
          <div className="gb-rows">
            {items.map((card) => (
              <ArticleRow key={card.id} card={card} />
            ))}
          </div>
        </section>
      )}

      {pages > 1 && (
        <nav className="gb-pager" aria-label="Pages">
          {page > 1 && (
            <Link
              to="/blog/category/$slug"
              params={{ slug: category.slug }}
              search={search(sort, page - 1)}
              className="gb-button"
            >
              Previous
            </Link>
          )}
          <span className="gb-small">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link
              to="/blog/category/$slug"
              params={{ slug: category.slug }}
              search={search(sort, page + 1)}
              className="gb-button"
            >
              Next
            </Link>
          )}
        </nav>
      )}

      <SubscribeForm
        key={`${lang}-${category.slug}`}
        lang={lang}
        source={{ type: "category", categorySlug: category.slug }}
      />
    </BlogLayout>
  );
}
