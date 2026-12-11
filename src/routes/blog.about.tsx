import { createFileRoute, redirect } from "@tanstack/react-router";

import { AuthorBox } from "@/blog/components/ArticleCard";
import { BlogLayout } from "@/blog/layouts/BlogLayout";
import { getHome } from "@/blog/server/public.functions";
import { blogHead, PUBLIC_CACHE } from "@/blog/utils/head";

export const Route = createFileRoute("/blog/about")({
  loader: async () => {
    const home = await getHome({ data: { lang: "en" } });
    if (!home) throw redirect({ to: "/blog" });
    return { about: home.about, author: home.author };
  },
  head: () =>
    blogHead({
      title: "About the GreyBox Blog",
      description: "What the GreyBox blog covers and who writes it.",
      path: "/blog/about",
    }),
  headers: () => PUBLIC_CACHE,
  component: Page,
});

function Page() {
  const { about, author } = Route.useLoaderData();
  return (
    <BlogLayout lang="en">
      <div className="gb-reading">
        <h1 className="gb-h1">About this blog</h1>
        <p className="gb-lead" style={{ whiteSpace: "pre-line" }}>
          {about ||
            "The GreyBox blog shares practical writing on websites, software and technology, in English and Tanglish."}
        </p>
        {author && (
          <section className="gb-section gb-panel">
            <AuthorBox author={author} />
          </section>
        )}
      </div>
    </BlogLayout>
  );
}
