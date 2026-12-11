import { createFileRoute, redirect } from "@tanstack/react-router";

import { adminHead, adminHeaders } from "@/admin/layouts/admin-head";
import { SetupNotice } from "@/admin/screens/AuthScreen";
import { getAdminState } from "@/admin/server/auth.functions";

// /admin: register the first time, then login, or the dashboard when signed in.
export const Route = createFileRoute("/admin/")({
  ssr: false,
  loader: async () => {
    const state = await getAdminState();
    if (state.signedIn) throw redirect({ to: "/admin/dashboard" });
    if (!state.problem) {
      throw redirect({ to: state.exists ? "/admin/login" : "/admin/register" });
    }
    return state;
  },
  head: adminHead,
  headers: adminHeaders,
  component: Page,
});

function Page() {
  return <SetupNotice problem={Route.useLoaderData().problem ?? ""} />;
}
