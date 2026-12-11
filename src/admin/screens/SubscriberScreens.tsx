import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { indiaToday, rangeFor } from "@/admin/analytics/range";
import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { ErrorBox, Load, PageHead, Pager, Status } from "@/admin/components/ui";
import { formatDateTime } from "@/blog/utils/date";
import { SubscriberStats, type Overview } from "./AnalyticsScreen";

const PREFERENCES: Record<string, string> = { en: "English", tl: "Tanglish", both: "Both" };

type Row = {
  id: string;
  name: string;
  email: string;
  preference: string;
  status: string;
  subscribedAt: string;
  sourceTitle: string;
  sourceUrl: string;
  lastEmailStatus: string;
  isNew: boolean;
};

const PERIODS = [
  ["", "Any date"],
  ["today", "Today"],
  ["week", "This week"],
  ["month", "This month"],
  ["custom", "Custom range"],
] as const;

/** The same India-time boundaries as the counts: weeks start on Monday. */
function periodDates(period: string, custom: { from: string; to: string }) {
  const today = indiaToday();
  if (period === "today") return { from: today, to: today };
  if (period === "month") {
    const { from, to } = rangeFor("month", custom);
    return { from, to };
  }
  if (period === "week") {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return { from: date.toISOString().slice(0, 10), to: today };
  }
  return period === "custom" ? custom : { from: "", to: "" };
}

export function SubscribersScreen() {
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    language: "",
    sort: "newest",
    page: 1,
  });
  const [period, setPeriod] = useState("");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const query = useAdmin<{ overview: Overview; total: number; items: Row[] }>("admin_subscribers", {
    p: { ...filters, ...periodDates(period, custom) },
  });
  const filter = (patch: Partial<typeof filters>) => setFilters({ ...filters, page: 1, ...patch });

  const select = (
    key: "status" | "language" | "sort",
    label: string,
    options: [string, string][],
  ) => (
    <select
      className="ga-input ga-auto"
      aria-label={label}
      value={filters[key]}
      onChange={(e) => filter({ [key]: e.target.value })}
    >
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <PageHead title="Subscriber management" />
      {query.data && <SubscriberStats data={query.data.overview} />}

      <div className="ga-card ga-actions">
        <input
          className="ga-input"
          style={{ maxWidth: 260 }}
          type="search"
          placeholder="Search name or email"
          aria-label="Search name or email"
          value={filters.q}
          onChange={(e) => filter({ q: e.target.value })}
        />
        {select("status", "Status", [
          ["", "All statuses"],
          ["active", "Active"],
          ["unsubscribed", "Unsubscribed"],
          ["suppressed", "Suppressed"],
        ])}
        {select("language", "Language", [
          ["", "All languages"],
          ["en", "English"],
          ["tl", "Tanglish"],
          ["both", "Both"],
        ])}
        <select
          className="ga-input ga-auto"
          aria-label="Subscribed"
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            filter({});
          }}
        >
          {PERIODS.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
        {period === "custom" &&
          (["from", "to"] as const).map((key) => (
            <input
              key={key}
              type="date"
              className="ga-input ga-auto"
              aria-label={key === "from" ? "Start date" : "End date"}
              value={custom[key]}
              onChange={(e) => {
                setCustom({ ...custom, [key]: e.target.value });
                filter({});
              }}
            />
          ))}
        {select("sort", "Sort", [
          ["newest", "Newest first"],
          ["oldest", "Oldest first"],
          ["email", "Email A–Z"],
          ["name", "Name A–Z"],
        ])}
      </div>

      <Load query={query}>
        {({ items, total }) =>
          items.length ? (
            <div className="ga-card">
              <table className="ga-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Language</th>
                    <th>Status</th>
                    <th>Subscribed</th>
                    <th>Last subscribed from</th>
                    <th>Last email</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row.id} data-new={row.isNew}>
                      <td data-label="Name">{row.name || "—"}</td>
                      <td data-label="Email">
                        <span>
                          {row.email} {row.isNew && <span className="ga-badge ga-new">New</span>}
                        </span>
                      </td>
                      <td data-label="Language">{PREFERENCES[row.preference]}</td>
                      <td data-label="Status">
                        <Status status={row.status} />
                      </td>
                      <td data-label="Subscribed">{formatDateTime(row.subscribedAt)}</td>
                      <td data-label="Source">
                        <span>
                          {row.sourceTitle}
                          <br />
                          <a href={row.sourceUrl} target="_blank" rel="noopener">
                            {row.sourceUrl}
                          </a>
                        </span>
                      </td>
                      <td data-label="Last email">
                        {row.lastEmailStatus.replace("_", " ") || "—"}
                      </td>
                      <td data-label="Actions">
                        <Link
                          to="/admin/subscribers/$id"
                          params={{ id: row.id }}
                          className="ga-btn ga-small"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager
                page={filters.page}
                size={25}
                total={total}
                onPage={(page) => setFilters({ ...filters, page })}
              />
            </div>
          ) : (
            <p className="ga-card ga-muted">No subscribers match.</p>
          )
        }
      </Load>
    </>
  );
}

type Detail = {
  id: string;
  name: string;
  email: string;
  preference: string;
  status: string;
  suppressedReason: string;
  subscribedAt: string;
  createdAt: string;
  consentAt: string;
  consentSource: string;
  consentVersion: string;
  unsubscribedAt: string | null;
  sourceTitle: string;
  sourceUrl: string;
  lastEmailStatus: string;
  events: { type: string; sourceTitle: string; createdAt: string }[];
  totals: { campaigns: number; sent: number; delivered: number; failed: number };
  campaigns: {
    id: string;
    name: string;
    language: string;
    status: string;
    sentAt: string | null;
  }[];
};

export function SubscriberScreen({ id }: { id: string }) {
  const query = useAdmin<Detail | null>("admin_subscriber", { p_id: id });
  const client = useQueryClient();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const act = async (action: "unsubscribe" | "delete", question: string) => {
    if (!confirm(question)) return;
    try {
      await callAdmin("admin_subscriber_action", { p_id: id, p_action: action });
      if (action === "delete") await navigate({ to: "/admin/subscribers" });
      await client.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <>
      <PageHead title="Subscriber">
        <Link to="/admin/subscribers" className="ga-btn">
          All subscribers
        </Link>
      </PageHead>
      <ErrorBox error={error} />
      <Load query={query}>
        {(s) =>
          !s ? (
            <p className="ga-card ga-muted">This subscriber no longer exists.</p>
          ) : (
            <>
              <section className="ga-card">
                <dl className="ga-facts">
                  {(
                    [
                      ["Name", s.name || "—"],
                      ["Email", s.email],
                      ["Language preference", PREFERENCES[s.preference]],
                      ["Status", s.status + (s.suppressedReason ? ` (${s.suppressedReason})` : "")],
                      ["First subscribed", formatDateTime(s.createdAt)],
                      ["Latest subscription", formatDateTime(s.subscribedAt)],
                      ["Consent given", formatDateTime(s.consentAt)],
                      ["Consent from", `${s.consentSource} (text ${s.consentVersion || "—"})`],
                      ["Last subscribed article", s.sourceTitle],
                      ["Source URL", s.sourceUrl],
                      ["Unsubscribed", formatDateTime(s.unsubscribedAt)],
                      ["Campaigns received", s.totals.campaigns],
                      ["Emails sent", s.totals.sent],
                      ["Delivered", s.totals.delivered],
                      ["Failed", s.totals.failed],
                      ["Last delivery status", s.lastEmailStatus.replace("_", " ") || "—"],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="ga-actions" style={{ marginTop: 14 }}>
                  {s.status === "active" && (
                    <button
                      type="button"
                      className="ga-btn"
                      onClick={() => act("unsubscribe", `Unsubscribe ${s.email}?`)}
                    >
                      Unsubscribe
                    </button>
                  )}
                  <button
                    type="button"
                    className="ga-btn ga-danger"
                    onClick={() =>
                      act(
                        "delete",
                        `Delete ${s.email} and their history for good? Use this when someone asks for their data to be removed.`,
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              </section>
              <section className="ga-card">
                <h2>Subscription and unsubscribe history</h2>
                <ul className="ga-list">
                  {s.events.map((e, i) => (
                    <li key={i}>
                      <span>
                        {e.type} · {e.sourceTitle}
                      </span>
                      <span className="ga-muted">{formatDateTime(e.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="ga-card">
                <h2>Campaign history</h2>
                {s.campaigns.length ? (
                  <ul className="ga-list">
                    {s.campaigns.map((c, i) => (
                      <li key={i}>
                        <Link to="/admin/campaigns/$id" params={{ id: c.id }}>
                          {c.name}
                        </Link>
                        <span className="ga-muted">
                          {c.language.toUpperCase()} · {c.status.replace("_", " ")} ·{" "}
                          {formatDateTime(c.sentAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ga-muted">No newsletter has been sent to this person.</p>
                )}
              </section>
            </>
          )
        }
      </Load>
    </>
  );
}
