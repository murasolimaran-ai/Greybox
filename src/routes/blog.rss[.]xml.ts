import { createFileRoute } from "@tanstack/react-router";

import { rssResponse } from "@/blog/server/feeds";

export const Route = createFileRoute("/blog/rss.xml")({
  server: { handlers: { GET: () => rssResponse() } },
});
