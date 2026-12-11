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
  Pin,
  Trophy,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { logoutAdmin } from "@/admin/server/auth.functions";

const NAV = [
  [
    "Overview",
    [
      ["Dashboard", "/admin/dashboard", LayoutDashboard],
      ["Analytics", "/admin/analytics", BarChart3],
    ],
  ],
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
          <img src="/greybox-logo.png" alt="" width="32" height="32" /> GreyBox <b>Admin</b>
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
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <main className="ga-main">{children}</main>
      </div>
    </div>
  );
}
