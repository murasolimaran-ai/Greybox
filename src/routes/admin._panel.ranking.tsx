import { createFileRoute } from "@tanstack/react-router";

import { RankingScreen } from "@/admin/screens/HomepageScreens";

export const Route = createFileRoute("/admin/_panel/ranking")({
  ssr: false,
  component: RankingScreen,
});
