import { createFileRoute } from "@tanstack/react-router";

import { HomepageScreen } from "@/admin/screens/HomepageScreens";

export const Route = createFileRoute("/admin/_panel/homepage")({
  ssr: false,
  component: HomepageScreen,
});
