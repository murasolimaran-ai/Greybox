import {
  CatchBoundary,
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useLocation,
  useRouter,
} from "@tanstack/react-router";

import { adminHead, adminHeaders } from "@/admin/layouts/admin-head";
import { AdminLayout } from "@/admin/layouts/AdminLayout";
import { Skeleton } from "@/admin/components/ui";
import { adminHome, checkAdmin } from "@/admin/session";

// Guard for the signed-in pages. Data access is checked again by the server and database.
export const Route = createFileRoute("/admin/_panel")({
  ssr: false,
  beforeLoad: async () => {
    const state = await checkAdmin();
    if (!state.signedIn) throw redirect({ to: adminHome(state) });
    return { admin: state };
  },
  head: adminHead,
  headers: adminHeaders,
  pendingComponent: PanelPending,
  pendingMs: 0,
  errorComponent: PanelError,
  component: Panel,
});

/** The page frame while the first sign-in check runs, so the screen is never blank. */
function PanelPending() {
  return (
    <div className="ga-root ga-app">
      <header className="ga-top">
        <span className="ga-brand">
          <img src="/greybox-logo-192.png" alt="" width="32" height="32" /> GreyBox <b>Admin</b>
        </span>
      </header>
      <div className="ga-shell">
        <nav className="ga-side" aria-hidden />
        <main className="ga-main">
          <Skeleton />
        </main>
      </div>
    </div>
  );
}

function Problem({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  const text = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <div className="ga-card" role="alert">
      <h2>This page did not load</h2>
      <p className="ga-muted" style={{ margin: "6px 0 14px" }}>
        {text}
      </p>
      <div className="ga-actions">
        <button
          type="button"
          className="ga-btn ga-primary"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Try again
        </button>
        <Link to="/admin/dashboard" className="ga-btn">
          Dashboard
        </Link>
        <a href="/admin/login" className="ga-btn">
          Log in again
        </a>
      </div>
    </div>
  );
}

/** The sign-in check itself failed: no sidebar yet, so a small page of its own. */
function PanelError(props: { error: unknown; reset: () => void }) {
  return (
    <div className="ga-root" style={{ padding: 24, maxWidth: 560, margin: "0 auto" }}>
      <Problem {...props} />
    </div>
  );
}

function Panel() {
  const { admin } = Route.useRouteContext();
  const location = useLocation();
  return (
    <AdminLayout name={admin.name}>
      {/* A page that fails keeps the menu and shows a retry, instead of replacing everything. */}
      <CatchBoundary
        getResetKey={() => location.pathname}
        errorComponent={Problem}
        onCatch={(error) => console.error(error)}
      >
        <Outlet />
      </CatchBoundary>
    </AdminLayout>
  );
}
