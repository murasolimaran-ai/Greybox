import { createFileRoute } from "@tanstack/react-router";

import { webhookRequest } from "@/blog/server/newsletter/http.server";

export const Route = createFileRoute("/api/newsletter/webhook")({
  server: { handlers: { POST: ({ request }) => webhookRequest(request) } },
});
