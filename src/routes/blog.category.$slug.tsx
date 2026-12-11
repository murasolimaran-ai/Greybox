import { createFileRoute, notFound } from "@tanstack/react-router";

import { loadList } from "@/blog/screens/list-route";
import { ListScreen, parseListSearch, type ListSearch } from "@/blog/screens/ListScreen";
import type { Language } from "@/blog/types";
import { blogHead, PUBLIC_CACHE } from "@/blog/utils/head";
import { breadcrumbSchema } from "@/lib/seo";

type CategorySearch = ListSearch & { lang?: Language };

export const Route = createFileRoute("/blog/category/$slug")({
  validateSearch: (search: Record<string, unknown>): CategorySearch => ({
    ...parseListSearch(search),
    ...(search["lang"] === "tl" ? { lang: "tl" as const } : {}),
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ params, deps }) => {
    const lang: Language = deps.lang ?? "en";
    const data = await loadList(lang, deps, params.slug);
    const category = data.categories.find((c) => c.slug === params.slug);
    if (!category) throw notFound();
    return { data, category, lang };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { category, lang } = loaderData;
    const path = `/blog/category/${category.slug}`;
    return blogHead({
      title: category.seoTitle || `${category.name} | GreyBox Blog`,
      description:
        category.seoDescription || category.description || `GreyBox articles on ${category.name}.`,
      path,
      noindex: lang !== "en" || category.count === 0,
      jsonLd: [
        breadcrumbSchema([
          { name: "Blog", path: "/blog" },
          { name: category.name, path },
        ]),
      ],
    });
  },
  headers: () => PUBLIC_CACHE,
  component: Page,
});

function Page() {
  const { data, category, lang } = Route.useLoaderData();
  return <ListScreen data={data} lang={lang} search={Route.useSearch()} category={category} />;
}
