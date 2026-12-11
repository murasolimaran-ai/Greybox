import { createFileRoute } from "@tanstack/react-router";

import { SubscriberScreen } from "@/admin/screens/SubscriberScreens";

export const Route = createFileRoute("/admin/_panel/subscribers/$id")({
  ssr: false,
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <SubscriberScreen key={id} id={id} />;
}
