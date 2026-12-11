import { createFileRoute } from "@tanstack/react-router";

import { runRequest } from "@/blog/server/newsletter/http.server";

export const Route = createFileRoute("/api/newsletter/run")({
  server: { handlers: { POST: ({ request }) => runRequest(request) } },
});
