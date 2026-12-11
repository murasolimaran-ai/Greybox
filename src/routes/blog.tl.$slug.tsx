import { createFileRoute } from "@tanstack/react-router";

import { ArticleMissing, articleHead, articleUrl, loadArticle } from "@/blog/screens/article-route";
import { ArticleScreen } from "@/blog/screens/ArticleScreen";
import { blogHead, PUBLIC_CACHE } from "@/blog/utils/head";

export const Route = createFileRoute("/blog/tl/$slug")({
  loader: ({ params }) => loadArticle("tl", params.slug),
  head: ({ loaderData }) =>
    loaderData
      ? articleHead(loaderData.article)
      : blogHead({
          title: "Article not found | GreyBox Blog",
          description: "This article is not available.",
          path: "/blog",
          noindex: true,
        }),
  headers: () => PUBLIC_CACHE,
  component: Page,
  notFoundComponent: (props) => <ArticleMissing lang="tl" data={props} />,
});

function Page() {
  const { article } = Route.useLoaderData();
  return <ArticleScreen key={article.id} article={article} url={articleUrl(article)} />;
}
