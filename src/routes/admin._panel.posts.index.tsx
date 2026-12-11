import { createFileRoute } from "@tanstack/react-router";

import { PostsScreen } from "@/admin/screens/PostsScreen";

export const Route = createFileRoute("/admin/_panel/posts/")({
  ssr: false,
  component: PostsScreen,
});
