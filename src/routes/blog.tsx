import { createFileRoute, Outlet } from "@tanstack/react-router";

import { PageLoader } from "@/blog/components/Loader";
import { BlogError, BlogNotFound } from "@/blog/screens/ErrorScreens";
import { getSite } from "@/blog/server/public.functions";
import { BLOG_STYLES } from "@/blog/utils/head";

/** Loads what every blog page's header and footer show. */
export const Route = createFileRoute("/blog")({
  validateSearch: (search: Record<string, unknown>): { lang?: "tl" } =>
    search["lang"] === "tl" ? { lang: "tl" } : {},
  loaderDeps: ({ search }) => ({ lang: search.lang }),
  loader: async ({ deps, location }) => {
    const tanglish = deps.lang === "tl" || location.pathname.startsWith("/blog/tl");
    return { site: await getSite({ data: { lang: tanglish ? "tl" : "en" } }) };
  },
  staleTime: 60_000,
  head: () => ({ links: BLOG_STYLES }),
  component: Outlet,
  // These also cover every page below /blog that has none of its own.
  pendingComponent: () => <PageLoader variant="full" />,
  errorComponent: BlogError,
  notFoundComponent: BlogNotFound,
});
