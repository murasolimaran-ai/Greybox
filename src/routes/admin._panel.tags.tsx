import { createFileRoute } from "@tanstack/react-router";

import { TagsScreen } from "@/admin/screens/TaxonomyScreens";

export const Route = createFileRoute("/admin/_panel/tags")({
  ssr: false,
  component: TagsScreen,
});
