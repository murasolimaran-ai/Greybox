import { createFileRoute } from "@tanstack/react-router";

import { MediaScreen } from "@/admin/screens/MediaScreen";

export const Route = createFileRoute("/admin/_panel/media")({
  ssr: false,
  component: MediaScreen,
});
