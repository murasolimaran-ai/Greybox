import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { CategoryScreen, type CategorySort } from "@/blog/screens/CategoryScreen";
import { getCategory } from "@/blog/server/public.functions";
import type { Language } from "@/blog/types";
import { blogHead, cacheIfLoaded } from "@/blog/utils/head";
import { breadcrumbSchema } from "@/lib/seo";

type CategorySearch = { sort?: Exclude<CategorySort, "all">; page?: number };

export const Route = createFileRoute("/blog/category/$slug")({
  validateSearch: (search: Record<string, unknown>): CategorySearch => {
    const sort = search["sort"];
    const page = Math.floor(Number(search["page"]));
    return {
      ...(sort === "latest" || sort === "popular" ? { sort } : {}),
      ...(page > 1 && page <= 500 ? { page } : {}),
    };
  },
  loaderDeps: ({ search }) => ({
    lang: (search as { lang?: "en" | "tl" }).lang ?? ("en" as Language),
    sort: search.sort ?? ("all" as CategorySort),
    page: search.page ?? 1,
  }),
  loader: async ({ params, deps }) => {
    const data = await getCategory({ data: { slug: params.slug, ...deps } });
    if (data === "unavailable") throw redirect({ to: "/blog" });
    if (!data) throw notFound();
    if ("to" in data) throw redirect({ href: data.to, statusCode: 301 });
    return { data, ...deps };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { data, lang, sort, page } = loaderData;
    const { category } = data;
    const path = `/blog/category/${category.slug}`;
    return blogHead({
      title: category.seoTitle || `${category.name} | GreyBox Blog`,
      description:
        category.seoDescription || category.description || `GreyBox articles on ${category.name}.`,
      path,
      noindex: lang !== "en" || sort !== "all" || page > 1 || category.count === 0,
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: category.name, path },
        ]),
      ],
    });
  },
  headers: cacheIfLoaded,
  component: Page,
});

function Page() {
  const { data, lang, sort, page } = Route.useLoaderData();
  return <CategoryScreen data={data} lang={lang} sort={sort} page={page} />;
}
