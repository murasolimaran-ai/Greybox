import { createFileRoute } from "@tanstack/react-router";

import { sitemapResponse } from "@/blog/server/feeds";

export const Route = createFileRoute("/blog-sitemap.xml")({
  server: { handlers: { GET: () => sitemapResponse() } },
});
