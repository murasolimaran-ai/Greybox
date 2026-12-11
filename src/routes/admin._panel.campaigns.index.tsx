import { createFileRoute } from "@tanstack/react-router";

import { CampaignsScreen } from "@/admin/screens/CampaignScreens";

export const Route = createFileRoute("/admin/_panel/campaigns/")({
  ssr: false,
  component: CampaignsScreen,
});
