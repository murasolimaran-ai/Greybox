import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { PinsScreen } from "@/admin/screens/HomepageScreens";

export const Route = createFileRoute("/admin/_panel/pins")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { category?: string } =>
    typeof search["category"] === "string" ? { category: search["category"] } : {},
  component: Page,
});

function Page() {
  const { category = "" } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <PinsScreen
      category={category}
      onCategory={(id) => void navigate({ to: "/admin/pins", search: { category: id } })}
    />
  );
}
