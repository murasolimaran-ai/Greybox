import { createFileRoute } from "@tanstack/react-router";

import { DashboardScreen } from "@/admin/screens/DashboardScreen";

export const Route = createFileRoute("/admin/_panel/dashboard")({
  ssr: false,
  component: DashboardScreen,
});
