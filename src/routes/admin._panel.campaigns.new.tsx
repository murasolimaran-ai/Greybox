import { createFileRoute } from "@tanstack/react-router";

import { NewsletterWizard } from "@/admin/screens/NewsletterWizard";

export const Route = createFileRoute("/admin/_panel/campaigns/new")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { article?: string } =>
    typeof search["article"] === "string" ? { article: search["article"] } : {},
  component: Page,
});

function Page() {
  return <NewsletterWizard groupId={Route.useSearch().article} />;
}
