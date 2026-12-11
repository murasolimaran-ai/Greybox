import { createFileRoute } from "@tanstack/react-router";

import { LanguagesScreen } from "@/admin/screens/OtherScreens";

export const Route = createFileRoute("/admin/_panel/languages")({
  ssr: false,
  component: LanguagesScreen,
});
