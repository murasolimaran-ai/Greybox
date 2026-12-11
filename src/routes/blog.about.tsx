import { createFileRoute } from "@tanstack/react-router";

import { AboutCard } from "@/blog/components/AboutCard";
import { BlogLayout, useSite } from "@/blog/layouts/BlogLayout";
import { blogHead, PUBLIC_CACHE } from "@/blog/utils/head";

export const Route = createFileRoute("/blog/about")({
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
  const lang = (Route.useSearch() as { lang?: "en" | "tl" }).lang ?? "en";
  const { about } = useSite();
  return (
    <BlogLayout lang={lang}>
      <div className="gb-reading">
        <h1 className="gb-h1">About this blog</h1>
        <p className="gb-lead" style={{ whiteSpace: "pre-line" }}>
          {about ||
            "The GreyBox blog shares practical writing on websites, software and technology, in English and Tanglish."}
        </p>
        <AboutCard />
      </div>
    </BlogLayout>
  );
}
