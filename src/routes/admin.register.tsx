import { createFileRoute, redirect } from "@tanstack/react-router";

import { adminHead, adminHeaders } from "@/admin/layouts/admin-head";
import { RegisterScreen } from "@/admin/screens/AuthScreen";
import { getAdminState } from "@/admin/server/auth.functions";

// Only open while no admin exists. The server and database enforce this too.
export const Route = createFileRoute("/admin/register")({
  ssr: false,
  loader: async () => {
    const state = await getAdminState();
    if (state.signedIn) throw redirect({ to: "/admin/dashboard" });
    if (state.problem) throw redirect({ to: "/admin" });
    if (state.exists) throw redirect({ to: "/admin/login" });
  },
  head: adminHead,
  headers: adminHeaders,
  component: RegisterScreen,
});
