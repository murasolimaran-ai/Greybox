import { createFileRoute, Outlet } from "@tanstack/react-router";

import { getSite } from "@/blog/server/public.functions";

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
  component: Outlet,
});
