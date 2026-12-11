import { createFileRoute, Outlet } from "@tanstack/react-router";

import { PageLoader } from "@/blog/components/Loader";
import { BlogError, BlogNotFound } from "@/blog/screens/ErrorScreens";
import { getSite } from "@/blog/server/public.functions";
import type { Language } from "@/blog/types";
import { BLOG_STYLES } from "@/blog/utils/head";
import { addressLanguage } from "@/blog/utils/language";

// Which language each cached copy holds. /blog and /blog/categories have the same
// search and different languages, so the search alone cannot tell them apart.
const held = new Map<string, Language>();

/** Loads what every blog page's header and footer show. */
export const Route = createFileRoute("/blog")({
  validateSearch: (search: Record<string, unknown>): { lang?: "en" | "tl" } =>
    search["lang"] === "tl" || search["lang"] === "en" ? { lang: search["lang"] } : {},
  loaderDeps: ({ search }) => ({ lang: search.lang }),
  loader: async ({ deps, location }) => {
    const lang = addressLanguage(location.pathname, deps.lang);
    const site = await getSite({ data: { lang } });
    held.set(deps.lang ?? "", lang);
    return { site };
  },
  staleTime: 60_000,
  shouldReload: ({ deps, location }) =>
    held.get(deps.lang ?? "") !== addressLanguage(location.pathname, deps.lang) || undefined,
  head: () => ({ links: BLOG_STYLES }),
  component: Outlet,
  // These also cover every page below /blog that has none of its own.
  pendingComponent: () => <PageLoader variant="full" />,
  errorComponent: BlogError,
  notFoundComponent: BlogNotFound,
});
