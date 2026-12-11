import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PreferencesScreen } from "@/blog/screens/SubscriptionScreens";
import { getSubscription } from "@/blog/server/public.functions";
import { blogHead } from "@/blog/utils/head";

export const Route = createFileRoute("/blog/preferences/$token")({
  loader: async ({ params }) =>
    z.string().uuid().safeParse(params.token).success
      ? getSubscription({ data: { token: params.token } })
      : null,
  head: () =>
    blogHead({
      title: "Email preferences | GreyBox Blog",
      description: "Manage your GreyBox Blog subscription.",
      path: "/blog/preferences",
      noindex: true,
    }),
  headers: () => ({ "cache-control": "private, no-store" }),
  component: Page,
});

function Page() {
  return <PreferencesScreen token={Route.useParams().token} data={Route.useLoaderData()} />;
}
