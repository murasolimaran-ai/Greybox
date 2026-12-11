import { Link, useRouteContext } from "@tanstack/react-router";

import { useAdmin } from "@/admin/components/api";
import { Load, PageHead } from "@/admin/components/ui";
import { LANGUAGE_NAMES, type Language } from "@/blog/types";
import { formatDateTime } from "@/blog/utils/date";

type Group = { posts: number; views: number; likes: number };
export type Dashboard = {
  posts: number;
  published: number;
  drafts: number;
  scheduled: number;
  views: number;
  visitors: number;
  likes: number;
  subscribers: number;
  seoWarnings: number;
  popular: { id: string; title: string; language: Language; views: number; likes: number }[];
  languages: (Group & { language: Language })[];
  categories: (Group & { name: string })[];
  missingAssets: { id: string; title: string }[];
  upcoming: { id: string; title: string; language: Language; publishAt: string }[];
  activity: { action: string; entity: string; detail: string; createdAt: string }[];
};

const Edit = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <Link to="/admin/posts/$id/edit" params={{ id }}>
    {children}
  </Link>
);

function useTracking() {
  return useRouteContext({ from: "/admin/_panel" }).admin.tracking;
}

function TrackingNotice() {
  if (useTracking()) return null;
  return (
    <p className="ga-info ga-warn">
      Views and likes are not being recorded. Set SUPABASE_SECRET_KEY and VISITOR_HASH_SALT.
    </p>
  );
}

const Stats = ({ items }: { items: [string, number | string][] }) => (
  <div className="ga-stats">
    {items.map(([label, value]) => (
      <div key={label} className="ga-stat">
        <strong>{value}</strong>
        <span className="ga-muted">{label}</span>
      </div>
    ))}
  </div>
);

function Breakdown({ title, rows }: { title: string; rows: (Group & { label: string })[] }) {
  return (
    <section className="ga-card">
      <h2>{title}</h2>
      {rows.length ? (
        <table className="ga-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Articles</th>
              <th>Views</th>
              <th>Likes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td data-label="Name">{row.label}</td>
                <td data-label="Articles">{row.posts}</td>
                <td data-label="Views">{row.views}</td>
                <td data-label="Likes">{row.likes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="ga-muted">No data yet.</p>
      )}
    </section>
  );
}

function Popular({ data }: { data: Dashboard }) {
  return (
    <section className="ga-card">
      <h2>Popular posts</h2>
      {data.popular.length ? (
        <ul className="ga-list">
          {data.popular.map((p) => (
            <li key={p.id}>
              <Edit id={p.id}>{p.title}</Edit>
              <span className="ga-muted">
                {p.language.toUpperCase()} · {p.views} views · {p.likes} likes
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ga-muted">No views or likes recorded yet.</p>
      )}
    </section>
  );
}

export function DashboardScreen() {
  const query = useAdmin<Dashboard>("admin_dashboard");
  return (
    <>
      <PageHead title="Dashboard">
        <Link to="/admin/posts/create" className="ga-btn ga-primary">
          Create blog
        </Link>
      </PageHead>
      <TrackingNotice />
      <Load query={query}>
        {(data) => (
          <>
            <Stats
              items={[
                ["Total posts", data.posts],
                ["Published", data.published],
                ["Drafts", data.drafts],
                ["Scheduled", data.scheduled],
                ["Views", data.views],
                ["Unique visitors", data.visitors],
                ["Likes", data.likes],
                ["Subscribers", data.subscribers],
              ]}
            />
            {data.seoWarnings > 0 && (
              <p className="ga-info ga-warn">
                {data.seoWarnings} article(s) have SEO warnings.{" "}
                <Link to="/admin/seo">Open SEO Manager</Link>
              </p>
            )}
            {data.missingAssets.length > 0 && (
              <div className="ga-info ga-warn">
                Missing images in:{" "}
                {data.missingAssets.map((a) => (
                  <span key={a.id} style={{ marginRight: 10 }}>
                    <Edit id={a.id}>{a.title || "Untitled"}</Edit>
                  </span>
                ))}
              </div>
            )}
            <section className="ga-card">
              <h2>Upcoming publications</h2>
              {data.upcoming.length ? (
                <ul className="ga-list">
                  {data.upcoming.map((p) => (
                    <li key={p.id}>
                      <Edit id={p.id}>{p.title}</Edit>
                      <span className="ga-muted">{formatDateTime(p.publishAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ga-muted">Nothing is scheduled.</p>
              )}
            </section>
            <Popular data={data} />
            <section className="ga-card">
              <h2>Recent activity</h2>
              <ul className="ga-list">
                {data.activity.map((a, i) => (
                  <li key={i}>
                    <span>
                      {a.action} · {a.entity.replace("post_", "")} {a.detail}
                    </span>
                    <span className="ga-muted">{formatDateTime(a.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </Load>
    </>
  );
}

export function AnalyticsScreen() {
  const query = useAdmin<Dashboard>("admin_dashboard");
  return (
    <>
      <PageHead title="Analytics" />
      <TrackingNotice />
      <p className="ga-info">
        These numbers come from this site only: one view per reader per article per day. No outside
        analytics service is connected.
      </p>
      <Load query={query}>
        {(data) => (
          <>
            <Stats
              items={[
                ["Views", data.views],
                ["Unique visitors (estimate)", data.visitors],
                ["Likes", data.likes],
              ]}
            />
            <Popular data={data} />
            <Breakdown
              title="English vs Tanglish"
              rows={data.languages.map((l) => ({ ...l, label: LANGUAGE_NAMES[l.language] }))}
            />
            <Breakdown
              title="Category performance"
              rows={data.categories.map((c) => ({ ...c, label: c.name }))}
            />
          </>
        )}
      </Load>
    </>
  );
}
