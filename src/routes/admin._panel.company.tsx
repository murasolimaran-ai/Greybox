import { createFileRoute } from "@tanstack/react-router";

import { CompanyScreen } from "@/admin/screens/HomepageScreens";

export const Route = createFileRoute("/admin/_panel/company")({
  ssr: false,
  component: CompanyScreen,
});
