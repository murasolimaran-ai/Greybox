import { createFileRoute } from "@tanstack/react-router";

import { EnquiriesScreen } from "@/admin/screens/EnquiriesScreen";

export const Route = createFileRoute("/admin/_panel/enquiries")({
  ssr: false,
  component: EnquiriesScreen,
});
