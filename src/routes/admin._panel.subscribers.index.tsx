import { createFileRoute } from "@tanstack/react-router";

import { SubscribersScreen } from "@/admin/screens/SubscriberScreens";

export const Route = createFileRoute("/admin/_panel/subscribers/")({
  ssr: false,
  component: SubscribersScreen,
});
