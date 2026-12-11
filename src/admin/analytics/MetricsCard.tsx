import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAdmin } from "@/admin/components/api";
import { Load } from "@/admin/components/ui";
import { bucketLabel, type Range } from "./range";

// Colour, dash and point shape together, so lines differ without colour too.
export const METRICS = [
  { key: "views", label: "Views", color: "#635BDB", dash: "0" },
  { key: "visitors", label: "Unique Visitors", color: "#159C82", dash: "7 4" },
  { key: "likes", label: "Likes", color: "#E59A32", dash: "2 4" },
  { key: "subscribers", label: "Subscribers", color: "#DB5B91", dash: "12 4 2 4" },
] as const;

type Key = (typeof METRICS)[number]["key"];
type Counts = Record<Key, number>;
export type Analytics = {
  totals: Counts;
  series: (Counts & { at: string })[];
  untimed: number;
};

const GRAIN_NAMES = { hour: "Hourly", day: "Daily", week: "Weekly", month: "Monthly" };

export function MetricsCard({
  range,
  language = "",
  category = "",
}: {
  range: Range;
  language?: string;
  category?: string;
}) {
  const [shown, setShown] = useState<Key[]>(METRICS.map((m) => m.key));
  const [table, setTable] = useState(false);
  const query = useAdmin<Analytics>("admin_analytics", { p: { ...range, language, category } });

  const toggle = (key: Key) =>
    setShown((current) =>
      current.includes(key)
        ? current.length > 1
          ? current.filter((k) => k !== key)
          : current
        : [...current, key],
    );

  return (
    <section className="ga-card" aria-label="Audience">
      <Load query={query}>
        {({ totals, series, untimed }) => {
          const empty = METRICS.every((m) => totals[m.key] === 0);
          return (
            <>
              <div className="ga-metrics">
                {METRICS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    className="ga-metric"
                    aria-pressed={shown.includes(m.key)}
                    onClick={() => toggle(m.key)}
                  >
                    <svg width="34" height="8" aria-hidden>
                      <line
                        x1="0"
                        x2="34"
                        y1="4"
                        y2="4"
                        stroke={m.color}
                        strokeWidth="3"
                        strokeDasharray={m.dash}
                      />
                    </svg>
                    <strong>{totals[m.key].toLocaleString("en-IN")}</strong>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
              {empty && <p className="ga-muted">No activity recorded in this period.</p>}
              {table ? (
                <div className="ga-scroll">
                  <table className="ga-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        {METRICS.map((m) => (
                          <th key={m.key}>{m.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {series.map((row) => (
                        <tr key={row.at}>
                          <td data-label="Time">{bucketLabel(row.at, range.grain)}</td>
                          {METRICS.map((m) => (
                            <td key={m.key} data-label={m.label}>
                              {row[m.key]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="ga-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                      <CartesianGrid stroke="#E7E8EF" vertical={false} />
                      <XAxis
                        dataKey="at"
                        tickFormatter={(v: string) => bucketLabel(v, range.grain)}
                        tick={{ fontSize: 12, fill: "#686D80" }}
                        minTickGap={24}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#686D80" }} />
                      <Tooltip labelFormatter={(v: string) => bucketLabel(v, range.grain)} />
                      {METRICS.filter((m) => shown.includes(m.key)).map((m) => (
                        <Line
                          key={m.key}
                          type="linear"
                          dataKey={m.key}
                          name={m.label}
                          stroke={m.color}
                          strokeDasharray={m.dash}
                          strokeWidth={2}
                          dot={false}
                          activeDot={{ r: 5 }}
                          isAnimationActive={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="ga-head" style={{ margin: "10px 0 0" }}>
                <span className="ga-muted">
                  {GRAIN_NAMES[range.grain]} · India time
                  {range.grain === "hour" && untimed > 0
                    ? ` · ${untimed} older view(s) have no recorded hour and show at 00:00`
                    : ""}
                </span>
                <button type="button" className="ga-btn ga-small" onClick={() => setTable(!table)}>
                  {table ? "Show chart" : "Show as table"}
                </button>
              </div>
            </>
          );
        }}
      </Load>
    </section>
  );
}
