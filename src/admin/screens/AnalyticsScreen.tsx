import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { MetricsCard } from "@/admin/analytics/MetricsCard";
import { RangeFilter, useRange } from "@/admin/analytics/RangeFilter";
import { useAdmin } from "@/admin/components/api";
import { Load, PageHead } from "@/admin/components/ui";
import type { Taxonomy } from "./TaxonomyScreens";
import type { Campaign } from "./CampaignScreens";

const COLORS = ["#635BDB", "#159C82", "#E59A32", "#DB5B91", "#9A9EAF"];
const NAMES: Record<string, string> = {
  en: "English",
  tl: "Tanglish",
  both: "Both languages",
  home: "Blog homepage",
  article: "Article pages",
  category: "Category pages",
  language: "Language pages",
};

type PerArticle = {
  id: string;
  title: string;
  language: string;
  views: number;
  likes: number;
  subscribers: number;
};
export type Overview = Record<
  | "total"
  | "active"
  | "unsubscribed"
  | "suppressed"
  | "today"
  | "week"
  | "month"
  | "en"
  | "tl"
  | "both",
  number
>;
type Report = {
  languages: {
    language: string;
    articles: number;
    views: number;
    likes: number;
    subscribers: number;
  }[];
  categories: { name: string; articles: number }[];
  topViewed: PerArticle[];
  topLiked: PerArticle[];
  acquisition: PerArticle[];
  publishing: { month: string; en: number; tl: number }[];
  sources: { source: string; subscribers: number }[];
  subscribers: Overview;
  campaigns: Campaign[];
};

const Empty = () => <p className="ga-muted">No data for this selection.</p>;

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="ga-card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Donut with its figures listed beside it. */
function Donut({ rows }: { rows: { name: string; value: number }[] }) {
  const data = rows.filter((r) => r.value > 0);
  if (!data.length) return <Empty />;
  return (
    <div className="ga-donut">
      <div style={{ width: 170, height: 170 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={46}
              outerRadius={80}
              paddingAngle={2}
              isAnimationActive={false}
            >
              {data.map((row, i) => (
                <Cell key={row.name} fill={COLORS[i % COLORS.length]!} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul>
        {data.map((row, i) => (
          <li key={row.name}>
            <i style={{ background: COLORS[i % COLORS.length] }} aria-hidden />
            {row.name}: <strong>{row.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Comparison of articles: a bar each, with the title written out. */
function Bars({ rows, value }: { rows: PerArticle[]; value: "views" | "likes" | "subscribers" }) {
  if (!rows.length) return <Empty />;
  const max = Math.max(...rows.map((r) => r[value]));
  return (
    <ol className="ga-bars">
      {rows.map((row) => (
        <li key={row.id} title={`${row.title}: ${row[value]} ${value}`}>
          <span>
            {row.title} <small className="ga-muted">{row.language.toUpperCase()}</small>
          </span>
          <strong>{row[value]}</strong>
          <i style={{ width: `${(row[value] / max) * 100}%` }} aria-hidden />
        </li>
      ))}
    </ol>
  );
}

function Publishing({ rows }: { rows: Report["publishing"] }) {
  if (!rows.length) return <Empty />;
  return (
    <>
      <div className="ga-chart ga-chart-small">
        <ResponsiveContainer>
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="#E7E8EF" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar
              isAnimationActive={false}
              dataKey="en"
              name="English"
              stackId="a"
              fill={COLORS[0]!}
            />
            <Bar
              isAnimationActive={false}
              dataKey="tl"
              name="Tanglish"
              stackId="a"
              fill={COLORS[1]!}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="ga-muted">Indigo: English · Teal: Tanglish</p>
    </>
  );
}

/** Top four categories, the rest together. */
function foldCategories(rows: Report["categories"]) {
  const top = rows.slice(0, 4).map((r) => ({ name: r.name, value: r.articles }));
  const rest = rows.slice(4).reduce((sum, r) => sum + r.articles, 0);
  return rest ? [...top, { name: "Other", value: rest }] : top;
}

function Delivery({ campaigns }: { campaigns: Campaign[] }) {
  if (!campaigns.length) return <Empty />;
  return (
    <table className="ga-table">
      <thead>
        <tr>
          <th>Campaign</th>
          <th>Recipients</th>
          <th>Sent</th>
          <th>Delivered</th>
          <th>Failed</th>
          <th>Bounced</th>
          <th>Delivery rate</th>
        </tr>
      </thead>
      <tbody>
        {campaigns.map((c) => (
          <tr key={c.id}>
            <td data-label="Campaign">{c.name}</td>
            <td data-label="Recipients">{c.eligible}</td>
            <td data-label="Sent">{c.sent}</td>
            <td data-label="Delivered">{c.delivered}</td>
            <td data-label="Failed">{c.failed}</td>
            <td data-label="Bounced">{c.bounced}</td>
            <td data-label="Delivery rate">
              {c.sent ? `${Math.round((c.delivered / c.sent) * 100)}%` : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function SubscriberStats({ data }: { data: Overview }) {
  return (
    <div className="ga-stats">
      {(
        [
          ["Total subscribers", data.total],
          ["Active", data.active],
          ["New today", data.today],
          ["New this week", data.week],
          ["New this month", data.month],
          ["Unsubscribed", data.unsubscribed],
          ["English", data.en],
          ["Tanglish", data.tl],
          ["Both languages", data.both],
          ["Suppressed", data.suppressed],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="ga-stat">
          <strong>{value}</strong>
          <span className="ga-muted">{label}</span>
        </div>
      ))}
    </div>
  );
}

export function AnalyticsScreen() {
  const range = useRange("30d");
  const [language, setLanguage] = useState("");
  const [category, setCategory] = useState("");
  const taxonomy = useAdmin<Taxonomy>("admin_taxonomy");
  const query = useAdmin<Report>("admin_report", {
    p: { from: range.range.from, to: range.range.to, language, category },
  });

  return (
    <>
      <PageHead title="Analytics" />
      <RangeFilter state={range}>
        <select
          className="ga-input ga-auto"
          aria-label="Language"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="">All languages</option>
          <option value="en">English</option>
          <option value="tl">Tanglish</option>
        </select>
        <select
          className="ga-input ga-auto"
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {taxonomy.data?.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </RangeFilter>

      <MetricsCard range={range.range} language={language} category={category} />

      <Load query={query}>
        {(data) => (
          <>
            <div className="ga-two">
              <Card title="Published articles by language">
                <Donut
                  rows={data.languages
                    .filter((l) => l.language !== "both")
                    .map((l) => ({ name: NAMES[l.language]!, value: l.articles }))}
                />
              </Card>
              <Card title="Articles by category">
                <Donut rows={foldCategories(data.categories)} />
              </Card>
            </div>
            <Card title="By language">
              <table className="ga-table">
                <thead>
                  <tr>
                    <th>Language</th>
                    <th>Articles</th>
                    <th>Views</th>
                    <th>Likes</th>
                    <th>New active subscribers</th>
                  </tr>
                </thead>
                <tbody>
                  {data.languages.map((l) => (
                    <tr key={l.language}>
                      <td data-label="Language">{NAMES[l.language]}</td>
                      <td data-label="Articles">{l.language === "both" ? "—" : l.articles}</td>
                      <td data-label="Views">{l.language === "both" ? "—" : l.views}</td>
                      <td data-label="Likes">{l.language === "both" ? "—" : l.likes}</td>
                      <td data-label="Subscribers">{l.subscribers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <div className="ga-two">
              <Card title="Top viewed articles">
                <Bars rows={data.topViewed} value="views" />
              </Card>
              <Card title="Most liked articles">
                <Bars rows={data.topLiked} value="likes" />
              </Card>
            </div>
            <Card title="Publishing by month">
              <Publishing rows={data.publishing} />
            </Card>

            <h2 className="ga-section">Subscribers</h2>
            <p className="ga-muted" style={{ marginBottom: 10 }}>
              These totals are current and do not follow the filters. Growth over time is the
              Subscribers line in the chart above.
            </p>
            <SubscriberStats data={data.subscribers} />
            <div className="ga-two">
              <Card title="Where people subscribed">
                <Donut
                  rows={data.sources.map((s) => ({
                    name: NAMES[s.source] ?? s.source,
                    value: s.subscribers,
                  }))}
                />
              </Card>
              <Card title="Articles that brought subscribers">
                <Bars rows={data.acquisition} value="subscribers" />
              </Card>
            </div>

            <h2 className="ga-section">Newsletter delivery</h2>
            <Card title="Campaigns created in this period">
              <Delivery campaigns={data.campaigns} />
            </Card>
          </>
        )}
      </Load>
    </>
  );
}
