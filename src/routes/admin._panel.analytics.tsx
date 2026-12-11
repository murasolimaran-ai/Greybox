import { createFileRoute } from "@tanstack/react-router";

import { AnalyticsScreen } from "@/admin/screens/AnalyticsScreen";

export const Route = createFileRoute("/admin/_panel/analytics")({
  ssr: false,
  component: AnalyticsScreen,
});
