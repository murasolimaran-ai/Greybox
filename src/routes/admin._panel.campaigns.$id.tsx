import { createFileRoute } from "@tanstack/react-router";

import { CampaignScreen } from "@/admin/screens/CampaignScreens";

export const Route = createFileRoute("/admin/_panel/campaigns/$id")({
  ssr: false,
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <CampaignScreen key={id} id={id} />;
}
