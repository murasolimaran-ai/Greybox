import { createFileRoute } from "@tanstack/react-router";

import { AuditScreen } from "@/admin/screens/OtherScreens";

export const Route = createFileRoute("/admin/_panel/audit")({
  ssr: false,
  component: AuditScreen,
});
