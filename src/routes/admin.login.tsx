import { createFileRoute, redirect } from "@tanstack/react-router";

import { adminHead, adminHeaders } from "@/admin/layouts/admin-head";
import { LoginScreen } from "@/admin/screens/AuthScreen";
import { getAdminState } from "@/admin/server/auth.functions";

export const Route = createFileRoute("/admin/login")({
  ssr: false,
  loader: async () => {
    const state = await getAdminState();
    if (state.signedIn) throw redirect({ to: "/admin/dashboard" });
    if (state.problem) throw redirect({ to: "/admin" });
    if (!state.exists) throw redirect({ to: "/admin/register" });
    return state;
  },
  head: adminHead,
  headers: adminHeaders,
  component: Page,
});

function Page() {
  return <LoginScreen state={Route.useLoaderData()} />;
}
