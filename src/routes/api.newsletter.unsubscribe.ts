import { createFileRoute } from "@tanstack/react-router";

import { oneClickRequest } from "@/blog/server/newsletter/http.server";

export const Route = createFileRoute("/api/newsletter/unsubscribe")({
  server: {
    handlers: {
      GET: ({ request }) => oneClickRequest(request),
      POST: ({ request }) => oneClickRequest(request),
    },
  },
});
