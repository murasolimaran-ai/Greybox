import { Link, useRouter } from "@tanstack/react-router";
import {
  BarChart3,
  CalendarDays,
  FilePlus2,
  FileText,
  FolderTree,
  History,
  Image,
  Languages,
  LayoutDashboard,
  Mail,
  Users,
  Menu,
  Search,
  Settings,
  Tags,
  UserRound,
  Building2,
  House,
  Inbox,
  Pin,
  Trophy,
} from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { useAdmin } from "@/admin/components/api";
import { logoutAdmin } from "@/admin/server/auth.functions";
import { FIRST_VIEW } from "@/admin/enquiries";
import { forgetAdmin } from "@/admin/session";

const NAV = [
  [
    "Overview",
    [
      ["Dashboard", "/admin/dashboard", LayoutDashboard],
      ["Analytics", "/admin/analytics", BarChart3],
    ],
  ],
  ["Portfolio", [["Enquiries", "/admin/enquiries", Inbox]]],
  [
    "Content",
    [
      ["Create Blog", "/admin/posts/create", FilePlus2],
      ["All Blog Posts", "/admin/posts", FileText],
      ["Categories", "/admin/categories", FolderTree],
      ["Tags", "/admin/tags", Tags],
      ["Media Library", "/admin/media", Image],
      ["Languages", "/admin/languages", Languages],
      ["Publishing Calendar", "/admin/calendar", CalendarDays],
      ["SEO Manager", "/admin/seo", Search],
    ],
  ],
  [
    "Homepage",
    [
      ["Homepage", "/admin/homepage", House],
      ["Category Pins", "/admin/pins", Pin],
      ["Article Ranking", "/admin/ranking", Trophy],
    ],
  ],
  [
    "Audience",
    [
      ["Subscribers", "/admin/subscribers", Users],
      ["Newsletter Campaigns", "/admin/campaigns", Mail],
    ],
  ],
  [
    "System",
    [
      ["Company & Social", "/admin/company", Building2],
      ["Profile", "/admin/profile", UserRound],
      ["Settings", "/admin/settings", Settings],
      ["Audit Logs", "/admin/audit", History],
    ],
  ],
] as const;

// Matches the CSS: from this width the menu is a column, below it a drawer.
const DESKTOP = "(min-width: 960px)";

/** Opens a row menu upwards when there is no room for it below, inside the content area. */
function placeMenu(event: MouseEvent<HTMLElement>) {
  const area = event.currentTarget;
  const button = (event.target as Element).closest('[aria-haspopup="menu"]');
  if (!button) return;
  requestAnimationFrame(() => {
    const pop = button.parentElement?.querySelector<HTMLElement>(".ga-pop");
    if (!pop) return;
    const bounds = area.getBoundingClientRect();
    const box = pop.getBoundingClientRect();
    const above = button.getBoundingClientRect().top - bounds.top;
    if (box.bottom <= bounds.bottom) return;
    if (above >= box.height + 4) pop.dataset["up"] = "true";
    // No room either way (short screens): bring the whole menu into view.
    else pop.scrollIntoView({ block: "nearest" });
  });
}

export function AdminLayout({ name, children }: { name: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const menuButton = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  // Same query as the Enquiries page's first view, so opening it needs no second request.
  const enquiries = useAdmin<{ newCount: number }>("admin_enquiries", { p: FIRST_VIEW });
  const waiting = enquiries.data?.newCount ?? 0;

  // While the drawer is open: focus is inside it, Escape closes it, and a wider window ends it.
  useEffect(() => {
    if (!open) return;
    const button = menuButton.current;
    const links = nav.current;
    (
      links?.querySelector<HTMLElement>('a[data-status="active"]') ?? links?.querySelector("a")
    )?.focus();
    const desktop = window.matchMedia(DESKTOP);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const widened = () => {
      if (desktop.matches) setOpen(false);
    };
    widened();
    document.addEventListener("keydown", escape);
    desktop.addEventListener("change", widened);
    return () => {
      document.removeEventListener("keydown", escape);
      desktop.removeEventListener("change", widened);
      button?.focus({ preventScroll: true });
    };
  }, [open]);

  // Back and forward restore the content position, but the menu stays where it is.
  useEffect(() => {
    let top: number | undefined;
    const before = router.subscribe("onBeforeLoad", () => {
      top = nav.current?.scrollTop;
    });
    // Runs after the router's own scroll restoration, which subscribed first.
    const after = router.subscribe("onRendered", () => {
      if (nav.current && top !== undefined) nav.current.scrollTop = top;
    });
    return () => {
      before();
      after();
    };
  }, [router]);

  return (
    <div className="ga-root ga-app">
      <header className="ga-top" inert={open}>
        <button
          ref={menuButton}
          type="button"
          className="ga-btn ga-menu"
          aria-label="Open menu"
          aria-controls="ga-side"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu size={18} aria-hidden />
        </button>
        <span className="ga-brand">
          <img src="/greybox-logo-192.png" alt="" width="32" height="32" /> GreyBox <b>Admin</b>
        </span>
        <span style={{ flex: 1 }} />
        <a href="/blog" target="_blank" rel="noopener">
          View blog
        </a>
        <button
          type="button"
          className="ga-btn ga-small"
          title={name}
          onClick={async () => {
            await logoutAdmin({ data: { everywhere: false } });
            forgetAdmin();
            await router.navigate({ to: "/admin/login" });
          }}
        >
          Log out
        </button>
      </header>
      <div className="ga-shell">
        <nav
          ref={nav}
          id="ga-side"
          className="ga-side"
          data-open={open}
          data-scroll-restoration-id="admin-nav"
          aria-label="Admin"
        >
          {NAV.map(([group, links]) => (
            <div key={group} role="group" aria-label={group}>
              <p aria-hidden>{group}</p>
              {links.map(([label, to, Icon]) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: true, includeSearch: false }}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={17} aria-hidden /> {label}
                  {to === "/admin/enquiries" && waiting > 0 && (
                    <span className="ga-badge ga-new" aria-label={`${waiting} new`}>
                      {waiting}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <button
          type="button"
          className="ga-backdrop"
          data-open={open}
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
        <main
          className="ga-main"
          data-scroll-restoration-id="admin-main"
          inert={open}
          onClick={placeMenu}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
