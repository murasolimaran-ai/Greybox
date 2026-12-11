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
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { logoutAdmin } from "@/admin/server/auth.functions";

const NAV = [
  ["Dashboard", "/admin/dashboard", LayoutDashboard],
  ["Create Blog", "/admin/posts/create", FilePlus2],
  ["All Blog Posts", "/admin/posts", FileText],
  ["Categories", "/admin/categories", FolderTree],
  ["Tags", "/admin/tags", Tags],
  ["Media Library", "/admin/media", Image],
  ["Languages", "/admin/languages", Languages],
  ["SEO Manager", "/admin/seo", Search],
  ["Publishing Calendar", "/admin/calendar", CalendarDays],
  ["Analytics", "/admin/analytics", BarChart3],
  ["Subscribers", "/admin/subscribers", Users],
  ["Newsletter Campaigns", "/admin/campaigns", Mail],
  ["Profile", "/admin/profile", UserRound],
  ["Audit Logs", "/admin/audit", History],
  ["Settings", "/admin/settings", Settings],
] as const;

export function AdminLayout({ name, children }: { name: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <div className="ga-root">
      <header className="ga-top">
        <button
          type="button"
          className="ga-btn ga-menu"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Menu size={18} aria-hidden />
        </button>
        <span className="ga-brand">
          <img src="/greybox-logo.png" alt="" width="32" height="32" /> GreyBox Admin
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
            await router.navigate({ to: "/admin/login" });
          }}
        >
          Log out
        </button>
      </header>
      <div className="ga-shell">
        <nav className="ga-side" data-open={open} aria-label="Admin">
          {NAV.map(([label, to, Icon]) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true, includeSearch: false }}
              onClick={() => setOpen(false)}
            >
              <Icon size={17} aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        <main className="ga-main">{children}</main>
      </div>
    </div>
  );
}
