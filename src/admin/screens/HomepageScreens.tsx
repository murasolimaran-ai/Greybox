import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { callAdmin, useAdmin } from "@/admin/components/api";
import { PickList, type PickItem } from "@/admin/components/PickList";
import { Field, Load, PageHead } from "@/admin/components/ui";
import { assetThumb, MediaPicker } from "@/admin/media/MediaPicker";
import { CategoryIcon } from "@/blog/components/icons";
import type { Asset } from "@/blog/types";
import { formatDate } from "@/blog/utils/date";
import { mediaUrl } from "@/blog/utils/media";
import { useSubmit } from "./OtherScreens";

type Pickable = {
  groupId: string;
  title: string;
  publishedAt: string;
  category: string | null;
  languages: string[];
  image: Asset | null;
};

type Homepage = {
  featured: string;
  supporting: string[];
  pinned: string[];
  topCategories: string[];
  articles: Pickable[];
  categories: { id: string; name: string; icon: string; count: number }[];
};

const articleItems = (articles: Pickable[]): PickItem[] =>
  articles.map((a) => ({
    id: a.groupId,
    title: a.title,
    sub: `${a.category ?? "No category"} · ${formatDate(a.publishedAt)} · ${a.languages.join(", ").toUpperCase()}`,
    image: a.image ? assetThumb(a.image) : undefined,
  }));

function Save({ busy, label }: { busy: boolean; label: string }) {
  return (
    <button className="ga-btn ga-primary" disabled={busy} style={{ marginTop: 14 }}>
      {label}
    </button>
  );
}

function HomepageForm({ initial }: { initial: Homepage }) {
  const [form, setForm] = useState(initial);
  const client = useQueryClient();
  const items = articleItems(initial.articles);
  const categories: PickItem[] = initial.categories.map((c) => ({
    id: c.id,
    title: c.name,
    sub: `${c.count} published`,
    icon: <CategoryIcon name={c.icon} />,
  }));

  const featured = useSubmit();
  const top = useSubmit();
  const pinned = useSubmit();

  const save = (part: Record<string, unknown>, message: string) => async () => {
    await callAdmin("admin_save_homepage", { p: part });
    await client.invalidateQueries({ queryKey: ["admin", "admin_homepage"] });
    return message;
  };

  return (
    <>
      <form
        className="ga-card"
        onSubmit={featured.submit(
          save({ featured: form.featured, supporting: form.supporting }, "Featured section saved."),
        )}
      >
        <h2>Featured section</h2>
        {featured.note}
        <Field label="Main featured article" hint="“Latest” features your newest article">
          <select
            className="ga-input"
            value={form.featured}
            onChange={(e) =>
              setForm({
                ...form,
                featured: e.target.value,
                supporting: form.supporting.filter((id) => id !== e.target.value),
              })
            }
          >
            <option value="">Latest</option>
            {initial.articles.map((a) => (
              <option key={a.groupId} value={a.groupId}>
                {a.title}
              </option>
            ))}
          </select>
        </Field>
        <h3 className="ga-sub">Supporting articles</h3>
        <p className="ga-muted" style={{ marginBottom: 10 }}>
          Shown beside the main one. Empty places take your newest articles.
        </p>
        <PickList
          ids={form.supporting}
          options={items.filter((i) => i.id !== form.featured)}
          max={3}
          noun="article"
          onChange={(supporting) => setForm({ ...form, supporting })}
        />
        <Save busy={featured.busy} label="Save featured section" />
      </form>

      <form
        className="ga-card"
        onSubmit={top.submit(save({ topCategories: form.topCategories }, "Top categories saved."))}
      >
        <h2>Top Categories</h2>
        {top.note}
        <p className="ga-muted" style={{ marginBottom: 10 }}>
          Only the categories chosen here appear in the bar on the blog home page.
        </p>
        <PickList
          ids={form.topCategories}
          options={categories}
          max={5}
          noun="category"
          onChange={(topCategories) => setForm({ ...form, topCategories })}
        />
        <Save busy={top.busy} label="Save top categories" />
      </form>

      <form
        className="ga-card"
        onSubmit={pinned.submit(save({ pinned: form.pinned }, "Pinned articles saved."))}
      >
        <h2>Homepage pinned articles</h2>
        {pinned.note}
        <p className="ga-muted" style={{ marginBottom: 10 }}>
          The second row of cards on the Latest tab, after your three newest articles. Readers see
          no “pinned” label.
        </p>
        <PickList
          ids={form.pinned}
          options={items}
          max={3}
          noun="article"
          onChange={(next) => setForm({ ...form, pinned: next })}
        />
        <Save busy={pinned.busy} label="Save pinned articles" />
      </form>
    </>
  );
}

export function HomepageScreen() {
  const query = useAdmin<Homepage>("admin_homepage");
  return (
    <>
      <PageHead title="Homepage">
        <a href="/blog" target="_blank" rel="noopener" className="ga-btn">
          View blog
        </a>
      </PageHead>
      <Load query={query}>{(data) => <HomepageForm initial={data} />}</Load>
    </>
  );
}

type Pins = { pins: string[]; articles: Pickable[] };

function PinForm({ categoryId, initial }: { categoryId: string; initial: Pins }) {
  const [pins, setPins] = useState(initial.pins);
  const { busy, submit, note } = useSubmit();
  const client = useQueryClient();
  return (
    <form
      onSubmit={submit(async () => {
        await callAdmin("admin_save_category_pins", { p: { categoryId, posts: pins } });
        await client.invalidateQueries({ queryKey: ["admin", "admin_category_pins"] });
        return "Pinned articles saved.";
      })}
    >
      <h3 className="ga-sub">Pinned Articles (Max 3)</h3>
      {note}
      {initial.articles.length === 0 && (
        <p className="ga-info">This category has no published articles yet.</p>
      )}
      <PickList
        ids={pins}
        options={articleItems(initial.articles)}
        max={3}
        noun="pinned article"
        onChange={setPins}
      />
      <Save busy={busy} label="Save pins" />
    </form>
  );
}

function PinLoader({ categoryId }: { categoryId: string }) {
  const query = useAdmin<Pins>("admin_category_pins", { p_category: categoryId });
  return <Load query={query}>{(data) => <PinForm categoryId={categoryId} initial={data} />}</Load>;
}

export function PinsScreen({
  category,
  onCategory,
}: {
  category: string;
  onCategory: (id: string) => void;
}) {
  const query = useAdmin<Homepage>("admin_homepage");
  return (
    <>
      <PageHead title="Pin Articles (Category)">
        <Link to="/admin/categories" className="ga-btn">
          Edit categories
        </Link>
      </PageHead>
      <Load query={query}>
        {({ categories }) => {
          const selected = categories.some((c) => c.id === category)
            ? category
            : (categories.find((c) => c.count > 0)?.id ?? categories[0]?.id ?? "");
          return (
            <div className="ga-card">
              <Field
                label="Select Category"
                hint="Pinned articles appear at the top of that category page only"
              >
                <select
                  className="ga-input"
                  value={selected}
                  onChange={(e) => onCategory(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                </select>
              </Field>
              {selected && <PinLoader key={selected} categoryId={selected} />}
            </div>
          );
        }}
      </Load>
    </>
  );
}

type Ranking = {
  settings: {
    views: number;
    visitors: number;
    visits: number;
    likes: number;
    windowHours: number | string;
    refreshMinutes: number;
    minViews: number;
    types: string[];
  };
  results: {
    kind: "popular" | "trending";
    language: string;
    position: number;
    score: number;
    title: string;
  }[];
};

const TYPES = ["article", "tutorial", "research", "review", "project", "news"];
const WEIGHTS = [
  ["views", "Total views"],
  ["visitors", "Unique visitors"],
  ["visits", "Visits"],
  ["likes", "Likes"],
] as const;

function RankingForm({ initial }: { initial: Ranking }) {
  const [form, setForm] = useState({
    ...initial.settings,
    windowHours: String(initial.settings.windowHours),
  });
  const { busy, submit, note } = useSubmit();
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["admin", "admin_ranking"] });

  const number = (
    key: "views" | "visitors" | "visits" | "likes" | "refreshMinutes" | "minViews",
    label: string,
    min: number,
    max: number,
    hint?: string,
  ) => (
    <Field label={label} hint={hint}>
      <input
        className="ga-input"
        type="number"
        min={min}
        max={max}
        required
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
      />
    </Field>
  );

  const total = WEIGHTS.reduce((sum, [key]) => sum + form[key], 0);

  return (
    <form
      className="ga-card"
      onSubmit={submit(async () => {
        await callAdmin("admin_save_ranking", { p: form });
        await refresh();
        return "Saved. Rankings were recalculated.";
      })}
    >
      <h2>Ranking rules</h2>
      {note}
      <h3 className="ga-sub">Weights</h3>
      <div className="ga-four">{WEIGHTS.map(([key, label]) => number(key, label, 0, 100))}</div>
      <p className="ga-muted" style={{ marginBottom: 14 }}>
        Total {total}. Each measure is compared with your best article before weighting.
      </p>
      <div className="ga-three">
        <Field label="Trending window">
          <select
            className="ga-input"
            value={form.windowHours}
            onChange={(e) => setForm({ ...form, windowHours: e.target.value })}
          >
            <option value="24">Last 24 hours</option>
            <option value="168">Last 7 days</option>
            <option value="720">Last 30 days</option>
          </select>
        </Field>
        {number("refreshMinutes", "Refresh every (minutes)", 5, 1440)}
        {number(
          "minViews",
          "Minimum views + likes",
          1,
          10000,
          "Articles below this are not ranked",
        )}
      </div>
      <h3 className="ga-sub">Article types that can be ranked</h3>
      {TYPES.map((type) => (
        <label key={type} className="ga-check" style={{ textTransform: "capitalize" }}>
          <input
            type="checkbox"
            checked={form.types.includes(type)}
            onChange={(e) =>
              setForm({
                ...form,
                types: e.target.checked
                  ? [...form.types, type]
                  : form.types.filter((t) => t !== type),
              })
            }
          />
          {type}
        </label>
      ))}
      <div className="ga-actions" style={{ marginTop: 14 }}>
        <button className="ga-btn ga-primary" disabled={busy}>
          Save ranking rules
        </button>
        <button
          type="button"
          className="ga-btn"
          disabled={busy}
          onClick={() =>
            void submit(async () => {
              await callAdmin("admin_refresh_rankings");
              await refresh();
              return "Rankings recalculated.";
            })()
          }
        >
          Refresh now
        </button>
      </div>
    </form>
  );
}

export function RankingScreen() {
  const query = useAdmin<Ranking>("admin_ranking");
  return (
    <>
      <PageHead title="Article Ranking" />
      <Load query={query}>
        {(data) => (
          <>
            <RankingForm initial={data} />
            {(["popular", "trending"] as const).map((kind) => {
              const rows = data.results.filter((r) => r.kind === kind);
              return (
                <section key={kind} className="ga-card">
                  <h2>{kind === "popular" ? "Popular now" : "Trending now"}</h2>
                  {rows.length ? (
                    <ul className="ga-list">
                      {rows.map((r) => (
                        <li key={`${r.language}-${r.position}`}>
                          <span>
                            {r.language.toUpperCase()} #{r.position} · {r.title}
                          </span>
                          <span className="ga-muted">score {r.score}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ga-muted">
                      No engagement yet, so nothing is ranked. The blog says the same to readers.
                    </p>
                  )}
                </section>
              );
            })}
          </>
        )}
      </Load>
    </>
  );
}

type Brand = Record<string, string>;
type StoredBrand = Brand & { enabled?: Record<string, boolean>; showProfile?: boolean };

/** Adds the https:// that people leave out when typing an address. */
const fullLink = (value: string) => {
  const text = value.trim().replace(/^http:\/\//i, "https://");
  return !text || text.startsWith("https://") ? text : `https://${text}`;
};

const LINKS = [
  ["websiteUrl", "Website URL"],
  ["profile", "GreyBox company profile URL"],
  ["facebook", "Facebook URL"],
  ["instagram", "Instagram URL"],
  ["reddit", "Reddit URL"],
  ["x", "X URL"],
  ["linkedin", "LinkedIn URL"],
] as const;

function CompanyForm({ initial }: { initial: StoredBrand }) {
  const [form, setForm] = useState<Brand>(() => {
    const { enabled: _enabled, showProfile: _show, ...text } = initial;
    return { companyName: "GreyBox Technologies", ...(text as Brand) };
  });
  const [enabled, setEnabled] = useState<Record<string, boolean>>(initial.enabled ?? {});
  const [picking, setPicking] = useState(false);
  const { busy, submit, note } = useSubmit();
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const onSubmit = (event: FormEvent) =>
    submit(async () => {
      const links = Object.fromEntries(LINKS.map(([key]) => [key, fullLink(form[key] ?? "")]));
      setForm((f) => ({ ...f, ...links }));
      await callAdmin("admin_save_brand", { p: { ...form, ...links, enabled } });
      return "Company details saved.";
    })(event);

  return (
    <form onSubmit={onSubmit}>
      <section className="ga-card">
        <h2>Company</h2>
        {note}
        <div className="ga-actions" style={{ marginBottom: 14 }}>
          <img
            src={form["logoPath"] ? mediaUrl(form["logoPath"]) : "/greybox-logo-192.png"}
            alt=""
            width="56"
            height="56"
            style={{ borderRadius: 14, objectFit: "cover" }}
          />
          <button type="button" className="ga-btn" onClick={() => setPicking(true)}>
            Change logo
          </button>
          {form["logoPath"] && (
            <button type="button" className="ga-btn" onClick={() => set("logoPath", "")}>
              Use default logo
            </button>
          )}
        </div>
        <Field label="Company name">
          <input
            className="ga-input"
            maxLength={80}
            value={form["companyName"] ?? ""}
            onChange={(e) => set("companyName", e.target.value)}
          />
        </Field>
        <Field label="Company description" hint="Shown in “About” on the blog">
          <textarea
            className="ga-input"
            maxLength={500}
            value={form["companyDescription"] ?? ""}
            onChange={(e) => set("companyDescription", e.target.value)}
          />
        </Field>
      </section>
      <section className="ga-card">
        <h2>Website and social links</h2>
        <p className="ga-muted" style={{ marginBottom: 12 }}>
          Only links switched on here appear on the blog. A switched-off link is kept, and visitors
          cannot see it. The top bar shows the profile, LinkedIn, X and Reddit; the footer shows
          all.
        </p>
        <div className="ga-two">
          {LINKS.map(([key, label]) => (
            <div key={key}>
              <Field label={label}>
                <input
                  className="ga-input"
                  inputMode="url"
                  maxLength={300}
                  placeholder="https://"
                  value={form[key] ?? ""}
                  onChange={(e) => set(key, e.target.value)}
                  onBlur={(e) => set(key, fullLink(e.target.value))}
                />
              </Field>
              {key !== "websiteUrl" && (
                <label className="ga-switch">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={enabled[key] ?? true}
                    onChange={(e) => setEnabled((on) => ({ ...on, [key]: e.target.checked }))}
                  />
                  Show on blog
                  <span className="ga-hidden">: {label}</span>
                </label>
              )}
            </div>
          ))}
        </div>
        <button className="ga-btn ga-primary" disabled={busy}>
          Save company and links
        </button>
      </section>
      <p className="ga-muted">
        The author’s name, photo, bio and professional title are on the{" "}
        <Link to="/admin/profile">Profile</Link> page.
      </p>
      {picking && (
        <MediaPicker
          title="Company logo"
          onClose={() => setPicking(false)}
          onPick={(asset) => {
            set("logoPath", asset.variants[0]?.path ?? asset.path);
            setPicking(false);
          }}
        />
      )}
    </form>
  );
}

export function CompanyScreen() {
  const query = useAdmin<StoredBrand>("admin_brand");
  return (
    <>
      <PageHead title="Company & Social" />
      <Load query={query}>{(brand) => <CompanyForm initial={brand} />}</Load>
    </>
  );
}
