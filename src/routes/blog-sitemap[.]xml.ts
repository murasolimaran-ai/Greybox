import { createFileRoute } from "@tanstack/react-router";

// The blog is now part of /sitemap.xml. Old links to this address still work.
export const Route = createFileRoute("/blog-sitemap.xml")({
  server: {
    handlers: {
      GET: () => new Response(null, { status: 301, headers: { location: "/sitemap.xml" } }),
    },
  },
});
