/** Date filters. All days are India (Asia/Kolkata) calendar days, as "YYYY-MM-DD". */
export const PRESETS = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["month", "This month"],
  ["lastMonth", "Last month"],
  ["1y", "Last 1 year"],
  ["2y", "Last 2 years"],
  ["3y", "Last 3 years"],
  ["custom", "Custom range"],
] as const;

export type Preset = (typeof PRESETS)[number][0];
export type Grain = "hour" | "day" | "week" | "month";
export type Range = { from: string; to: string; grain: Grain };

const iso = (date: Date) => date.toISOString().slice(0, 10);
// Calendar arithmetic is done on UTC dates so the browser's time zone cannot move a day.
const at = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));

export const indiaToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

export function grainFor(from: string, to: string): Grain {
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
  if (days <= 2) return "hour";
  if (days <= 45) return "day";
  if (days <= 180) return "week";
  return "month";
}

export function rangeFor(
  preset: Preset,
  custom: { from: string; to: string },
  today = indiaToday(),
): Range {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const month = m - 1;
  const back = (days: number) => iso(at(y, month, d - days));
  let from = today;
  let to = today;

  if (preset === "yesterday") from = to = back(1);
  else if (preset === "7d") from = back(6);
  else if (preset === "30d") from = back(29);
  else if (preset === "month") from = iso(at(y, month, 1));
  else if (preset === "lastMonth") {
    from = iso(at(y, month - 1, 1));
    to = iso(at(y, month, 0));
  } else if (preset === "1y" || preset === "2y" || preset === "3y") {
    from = iso(at(y - Number(preset[0]), month, d + 1));
  } else if (preset === "custom") {
    from = custom.from || today;
    to = custom.to || today;
    if (from > to) [from, to] = [to, from];
  }
  return { from, to, grain: grainFor(from, to) };
}

const parts = (value: string) => {
  const [date = "", time = ""] = value.split("T");
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return { date: at(y, m - 1, d), hour: time.slice(0, 2) };
};

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" });
const dayLabel = format({ day: "numeric", month: "short" });
const monthLabel = format({ month: "short", year: "2-digit" });

/** Axis and tooltip label for one bucket. The value is already India time. */
export function bucketLabel(value: string, grain: Grain) {
  const { date, hour } = parts(value);
  if (grain === "hour") return `${hour}:00`;
  if (grain === "month") return monthLabel.format(date);
  return dayLabel.format(date);
}
