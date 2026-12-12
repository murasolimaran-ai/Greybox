import { createFileRoute } from "@tanstack/react-router";

import { LegacyBlogIndex } from "@/blog/legacy/LegacyBlogIndex";
import { HomeScreen, type HomeTab } from "@/blog/screens/HomeScreen";
import { getHome, getList } from "@/blog/server/public.functions";
import { blogHead, cacheIfLoaded } from "@/blog/utils/head";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

type HomeSearch = { tab?: Exclude<HomeTab, "latest">; page?: number };

export const Route = createFileRoute("/blog/")({
  validateSearch: (search: Record<string, unknown>): HomeSearch => {
    const tab = search["tab"];
    const page = Math.floor(Number(search["page"]));
    return {
      ...(tab === "popular" || tab === "trending" ? { tab } : {}),
      ...(page > 1 && page <= 500 ? { page } : {}),
    };
  },
  loaderDeps: ({ search }) => ({
    lang: (search as { lang?: "en" | "tl" }).lang ?? ("tl" as const),
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    const [home, all] = await Promise.all([
      getHome({ data: { lang: deps.lang } }),
      getList({ data: { lang: deps.lang, q: "", category: null, page: deps.page } }),
    ]);
    return { ...deps, home, all };
  },
  head: ({ loaderData }) => {
    const page = {
      title: "GreyBox Blog | AI, Web Development & Technology Tutorials",
      description:
        "Explore practical technology tutorials, AI and machine learning guides, web development articles, software engineering insights and real project experiences from GreyBox.",
      path: "/blog",
      jsonLd: [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ]),
      ],
    };
    return loaderData?.home
      ? blogHead({ ...page, noindex: loaderData.lang === "en" || loaderData.page > 1 })
      : seoHead(page);
  },
  headers: cacheIfLoaded,
  component: BlogIndex,
});

function BlogIndex() {
  const { home, all, lang, page } = Route.useLoaderData();
  const { tab } = Route.useSearch();
  return home ? (
    <HomeScreen home={home} all={all} page={page} lang={lang} tab={tab ?? "latest"} />
  ) : (
    <LegacyBlogIndex />
  );
}
