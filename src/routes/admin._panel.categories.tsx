import { createFileRoute } from "@tanstack/react-router";

import { CategoriesScreen } from "@/admin/screens/TaxonomyScreens";

export const Route = createFileRoute("/admin/_panel/categories")({
  ssr: false,
  component: CategoriesScreen,
});
