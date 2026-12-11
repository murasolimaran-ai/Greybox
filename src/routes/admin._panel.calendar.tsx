import { createFileRoute } from "@tanstack/react-router";

import { CalendarScreen } from "@/admin/screens/OtherScreens";

export const Route = createFileRoute("/admin/_panel/calendar")({
  ssr: false,
  component: CalendarScreen,
});
