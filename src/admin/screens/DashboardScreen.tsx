import { Link, useRouteContext } from "@tanstack/react-router";

import { MetricsCard } from "@/admin/analytics/MetricsCard";
import { RangeFilter, useRange } from "@/admin/analytics/RangeFilter";
import { useAdmin } from "@/admin/components/api";
import { Load, PageHead } from "@/admin/components/ui";
import type { Language } from "@/blog/types";
import { formatDateTime } from "@/blog/utils/date";

export type Dashboard = {
  posts: number;
  published: number;
  drafts: number;
  scheduled: number;
  seoWarnings: number;
  popular: { id: string; title: string; language: Language; views: number; likes: number }[];
  missingAssets: { id: string; title: string }[];
  upcoming: { id: string; title: string; language: Language; publishAt: string }[];
  activity: { action: string; entity: string; detail: string; createdAt: string }[];
};

const Edit = ({ id, title }: { id: string; title: string }) => (
  <Link to="/admin/posts/$id/edit" params={{ id }} className="ga-title" title={title}>
    {title}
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

function Popular({ data }: { data: Dashboard }) {
  return (
    <section className="ga-card">
      <h2>Popular posts</h2>
      {data.popular.length ? (
        <ul className="ga-list">
          {data.popular.map((p) => (
            <li key={p.id}>
              <Edit id={p.id} title={p.title} />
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
  const range = useRange("30d");
  return (
    <>
      <PageHead title="Dashboard">
        <Link to="/admin/posts/create" className="ga-btn ga-primary">
          Create blog
        </Link>
      </PageHead>
      <TrackingNotice />
      <RangeFilter state={range} />
      <MetricsCard range={range.range} />
      <Load query={query}>
        {(data) => (
          <>
            <Stats
              items={[
                ["Total posts", data.posts],
                ["Published", data.published],
                ["Drafts", data.drafts],
                ["Scheduled", data.scheduled],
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
                  <span
                    key={a.id}
                    style={{
                      display: "inline-block",
                      verticalAlign: "top",
                      maxWidth: "100%",
                      marginRight: 10,
                    }}
                  >
                    <Edit id={a.id} title={a.title || "Untitled"} />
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
                      <Edit id={p.id} title={p.title} />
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
