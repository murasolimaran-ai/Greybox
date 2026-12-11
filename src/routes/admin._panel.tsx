import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { adminHead, adminHeaders } from "@/admin/layouts/admin-head";
import { AdminLayout } from "@/admin/layouts/AdminLayout";
import { getAdminState } from "@/admin/server/auth.functions";

// Guard for the signed-in pages. Data access is checked again by the server and database.
export const Route = createFileRoute("/admin/_panel")({
  ssr: false,
  beforeLoad: async () => {
    const state = await getAdminState();
    if (!state.signedIn) {
      throw redirect({
        to: state.problem ? "/admin" : state.exists ? "/admin/login" : "/admin/register",
      });
    }
    return { admin: state };
  },
  head: adminHead,
  headers: adminHeaders,
  component: Panel,
});

function Panel() {
  const { admin } = Route.useRouteContext();
  return (
    <AdminLayout name={admin.name}>
      <Outlet />
    </AdminLayout>
  );
}
