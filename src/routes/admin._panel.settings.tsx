import { createFileRoute } from "@tanstack/react-router";

import { SettingsScreen } from "@/admin/screens/AccountScreens";

export const Route = createFileRoute("/admin/_panel/settings")({
  ssr: false,
  component: SettingsScreen,
});
