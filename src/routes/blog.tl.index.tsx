import { createFileRoute } from "@tanstack/react-router";

import { listHead, loadList } from "@/blog/screens/list-route";
import { ListScreen, parseListSearch } from "@/blog/screens/ListScreen";
import { PUBLIC_CACHE } from "@/blog/utils/head";

export const Route = createFileRoute("/blog/tl/")({
  validateSearch: parseListSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadList("tl", deps, null),
  head: ({ match }) => listHead("tl", match.search),
  headers: () => PUBLIC_CACHE,
  component: Page,
});

function Page() {
  return <ListScreen data={Route.useLoaderData()} lang="tl" search={Route.useSearch()} />;
}
