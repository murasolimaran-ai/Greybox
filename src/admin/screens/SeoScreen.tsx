import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { ErrorBox, Field, Load, PageHead } from "@/admin/components/ui";
import type { Language } from "@/blog/types";

type Seo = {
  articles: {
    id: string;
    title: string;
    language: Language;
    status: string;
    noindex: boolean;
    warnings: string[];
  }[];
  redirects: { from: string; to: string; issues: string[] }[];
};

const ISSUES: Record<string, string> = {
  loop: "Loop: this redirect goes round in circles",
  chain: "Chain: point it straight at the final address",
  broken: "Broken: the target is not a published page",
  unused: "Never used: the old address is a live article",
};

function Redirects({ redirects }: { redirects: Seo["redirects"] }) {
  const [form, setForm] = useState({ from: "", to: "" });
  const [error, setError] = useState("");
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["admin", "admin_seo"] });
  const problems = redirects.filter((r) => r.issues.length).length;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await callAdmin("admin_save_redirect", { p_from: form.from.trim(), p_to: form.to.trim() });
      setForm({ from: "", to: "" });
      await refresh();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <section className="ga-card">
      <h2>Redirects (301)</h2>
      <p className="ga-muted" style={{ marginBottom: 10 }}>
        Added automatically when a published slug changes.{" "}
        {problems ? `${problems} need attention.` : "No problems found."}
      </p>
      <form onSubmit={save} className="ga-two">
        <Field label="Old address">
          <input
            className="ga-input"
            required
            placeholder="/blog/en/old-title"
            value={form.from}
            onChange={(e) => setForm({ ...form, from: e.target.value })}
          />
        </Field>
        <Field label="New address">
          <input
            className="ga-input"
            required
            placeholder="/blog/en/new-title"
            value={form.to}
            onChange={(e) => setForm({ ...form, to: e.target.value })}
          />
        </Field>
        <div>
          <button className="ga-btn">Save redirect</button>
        </div>
      </form>
      <ErrorBox error={error} />
      <ul className="ga-list" style={{ marginTop: 10 }}>
        {redirects.map((r) => (
          <li key={r.from}>
            <span>
              {r.from} → {r.to}
              {r.issues.map((issue) => (
                <span
                  key={issue}
                  className="ga-info ga-warn"
                  style={{ display: "block", margin: 4 }}
                >
                  {ISSUES[issue]}
                </span>
              ))}
            </span>
            <span className="ga-actions">
              <button type="button" className="ga-btn ga-small" onClick={() => setForm(r)}>
                Edit
              </button>
              <button
                type="button"
                className="ga-btn ga-small ga-danger"
                onClick={async () => {
                  if (!confirm("Remove this redirect? The old link will stop working.")) return;
                  await callAdmin("admin_delete_redirect", { p_from: r.from });
                  await refresh();
                }}
              >
                Remove
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SeoScreen() {
  const query = useAdmin<Seo>("admin_seo");
  return (
    <>
      <PageHead title="SEO manager" />
      <p className="ga-info">
        These checks help search engines understand your pages. They do not guarantee ranking or
        indexing. Sitemaps: <a href="/sitemap.xml">/sitemap.xml</a> ·{" "}
        <a href="/blog-sitemap.xml">/blog-sitemap.xml</a> (rebuilt automatically) · RSS:{" "}
        <a href="/blog/rss.xml">/blog/rss.xml</a>
      </p>
      <Load query={query}>
        {(data) => (
          <>
            <Redirects redirects={data.redirects} />
            <section className="ga-card">
              <h2>Articles</h2>
              <ul className="ga-list">
                {data.articles.map((a) => (
                  <li key={a.id}>
                    <span>
                      <Link to="/admin/posts/$id/edit" params={{ id: a.id }} search={{ step: 6 }}>
                        {a.title || "Untitled"}
                      </Link>{" "}
                      <span className="ga-muted">
                        {a.language.toUpperCase()}
                        {a.noindex && " · noindex"}
                      </span>
                    </span>
                    <span className="ga-muted">
                      {a.warnings.length ? a.warnings.join(" · ") : "No warnings"}
                    </span>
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
