import { createFileRoute } from "@tanstack/react-router";

import { SeoScreen } from "@/admin/screens/OtherScreens";

export const Route = createFileRoute("/admin/_panel/seo")({
  ssr: false,
  component: SeoScreen,
});
