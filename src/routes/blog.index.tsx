import { createFileRoute } from "@tanstack/react-router";

import { LegacyBlogIndex } from "@/blog/legacy/LegacyBlogIndex";
import { HomeScreen } from "@/blog/screens/HomeScreen";
import { getHome } from "@/blog/server/public.functions";
import { blogHead, PUBLIC_CACHE } from "@/blog/utils/head";
import { breadcrumbSchema, seoHead } from "@/lib/seo";

export const Route = createFileRoute("/blog/")({
  loader: async () => ({ home: await getHome({ data: { lang: "en" } }) }),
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
    return loaderData?.home ? blogHead(page) : seoHead(page);
  },
  headers: () => PUBLIC_CACHE,
  component: BlogIndex,
});

function BlogIndex() {
  const { home } = Route.useLoaderData();
  return home ? <HomeScreen home={home} /> : <LegacyBlogIndex />;
}
