import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { UnsubscribeScreen } from "@/blog/screens/SubscriptionScreens";
import { getSubscription } from "@/blog/server/public.functions";
import { blogHead } from "@/blog/utils/head";

export const Route = createFileRoute("/blog/unsubscribe/$token")({
  loader: async ({ params }) =>
    z.string().uuid().safeParse(params.token).success
      ? getSubscription({ data: { token: params.token } })
      : null,
  head: () =>
    blogHead({
      title: "Unsubscribe | GreyBox Blog",
      description: "Manage your GreyBox Blog subscription.",
      path: "/blog/unsubscribe",
      noindex: true,
    }),
  headers: () => ({ "cache-control": "private, no-store" }),
  component: Page,
});

function Page() {
  return <UnsubscribeScreen token={Route.useParams().token} data={Route.useLoaderData()} />;
}
