import { createFileRoute } from "@tanstack/react-router";

import { ProfileScreen } from "@/admin/screens/AccountScreens";

export const Route = createFileRoute("/admin/_panel/profile")({
  ssr: false,
  component: ProfileScreen,
});
