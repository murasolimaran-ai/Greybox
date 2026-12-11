import { createFileRoute } from "@tanstack/react-router";

import { LegacyBlogIndex } from "@/blog/legacy/LegacyBlogIndex";
import { HomeScreen, type HomeTab } from "@/blog/screens/HomeScreen";
import { getHome } from "@/blog/server/public.functions";
import { blogHead, PUBLIC_CACHE } from "@/blog/utils/head";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

export const Route = createFileRoute("/blog/")({
  validateSearch: (search: Record<string, unknown>): { tab?: Exclude<HomeTab, "latest"> } =>
    search["tab"] === "popular" || search["tab"] === "trending" ? { tab: search["tab"] } : {},
  loaderDeps: ({ search }) => ({ lang: (search as { lang?: "tl" }).lang ?? ("en" as const) }),
  loader: async ({ deps }) => ({
    lang: deps.lang,
    home: await getHome({ data: { lang: deps.lang } }),
  }),
  head: ({ loaderData }) => {
    const page = {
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
    };
    return loaderData?.home
      ? blogHead({ ...page, noindex: loaderData.lang === "tl" })
      : seoHead(page);
  },
  headers: () => PUBLIC_CACHE,
  component: BlogIndex,
});

function BlogIndex() {
  const { home, lang } = Route.useLoaderData();
  const { tab } = Route.useSearch();
  return home ? <HomeScreen home={home} lang={lang} tab={tab ?? "latest"} /> : <LegacyBlogIndex />;
}
