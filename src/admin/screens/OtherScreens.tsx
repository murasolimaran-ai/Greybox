import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { Dialog, ErrorBox, Load, PageHead, Status } from "@/admin/components/ui";
import { AssetDetails, MediaGrid, type LibraryAsset } from "@/admin/media/MediaPicker";
import { deleteMedia } from "@/admin/media/storage";
import { LANGUAGES, LANGUAGE_NAMES, type Language } from "@/blog/types";
import { formatDateTime } from "@/blog/utils/date";
import { mediaUrl } from "@/blog/utils/media";

const Edit = ({ id, step, children }: { id: string; step?: number; children: React.ReactNode }) => (
  <Link to="/admin/posts/$id/edit" params={{ id }} search={step ? { step } : {}}>
    {children}
  </Link>
);

export function MediaScreen() {
  const [asset, setAsset] = useState<LibraryAsset | null>(null);
  const [error, setError] = useState("");
  const client = useQueryClient();

  return (
    <>
      <PageHead title="Media library" />
      <div className="ga-card">
        <MediaGrid onSelect={setAsset} />
      </div>
      {asset && (
        <Dialog title="File details" onClose={() => setAsset(null)}>
          <ErrorBox error={error} />
          <AssetDetails asset={asset} onSaved={() => {}} />
          <div className="ga-actions" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="ga-btn"
              onClick={() => void navigator.clipboard.writeText(mediaUrl(asset.path))}
            >
              Copy file URL
            </button>
            <button
              type="button"
              className="ga-btn ga-danger"
              onClick={async () => {
                if (!confirm("Delete this file for good?")) return;
                try {
                  await deleteMedia(asset.id);
                  await client.invalidateQueries({ queryKey: ["admin", "admin_assets"] });
                  setAsset(null);
                  setError("");
                } catch (e) {
                  setError(errorText(e));
                }
              }}
            >
              Delete file
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

type Versions = Partial<Record<Language, { id: string; title: string; status: string }>>;

export function LanguagesScreen() {
  const query = useAdmin<{ groupId: string; versions: Versions }[]>("admin_languages");
  return (
    <>
      <PageHead title="Languages" />
      <p className="ga-info">
        Each row is one article. “EN” and “TL” are separate pages linked together, with their own
        URL, SEO settings and status.
      </p>
      <Load query={query}>
        {(groups) => (
          <div className="ga-card">
            <table className="ga-table">
              <thead>
                <tr>
                  {LANGUAGES.map((l) => (
                    <th key={l}>{LANGUAGE_NAMES[l]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.map(({ groupId, versions }) => (
                  <tr key={groupId}>
                    {LANGUAGES.map((lang) => {
                      const version = versions[lang];
                      return (
                        <td key={lang} data-label={LANGUAGE_NAMES[lang]}>
                          {version ? (
                            <span>
                              <Edit id={version.id}>{version.title || "Untitled"}</Edit>{" "}
                              <Status status={version.status} />
                            </span>
                          ) : (
                            <Link
                              to="/admin/posts/create"
                              search={{ group: groupId, lang }}
                              className="ga-btn ga-small"
                            >
                              Create translation
                            </Link>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Load>
    </>
  );
}

type Seo = {
  articles: {
    id: string;
    title: string;
    language: Language;
    status: string;
    noindex: boolean;
    warnings: string[];
  }[];
  redirects: { from: string; to: string }[];
};

export function SeoScreen() {
  const query = useAdmin<Seo>("admin_seo");
  const client = useQueryClient();
  return (
    <>
      <PageHead title="SEO manager" />
      <p className="ga-info">
        These checks help search engines understand your pages. They do not guarantee ranking or
        indexing. Sitemap: <a href="/blog-sitemap.xml">/blog-sitemap.xml</a> · RSS:{" "}
        <a href="/blog/rss.xml">/blog/rss.xml</a>
      </p>
      <Load query={query}>
        {(data) => (
          <>
            <section className="ga-card">
              <h2>Articles</h2>
              <ul className="ga-list">
                {data.articles.map((a) => (
                  <li key={a.id}>
                    <span>
                      <Edit id={a.id} step={6}>
                        {a.title || "Untitled"}
                      </Edit>{" "}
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
            <section className="ga-card">
              <h2>Redirects (301)</h2>
              {!data.redirects.length && (
                <p className="ga-muted">Created automatically when a published slug changes.</p>
              )}
              <ul className="ga-list">
                {data.redirects.map((r) => (
                  <li key={r.from}>
                    <span>
                      {r.from} → {r.to}
                    </span>
                    <button
                      type="button"
                      className="ga-btn ga-small ga-danger"
                      onClick={async () => {
                        if (!confirm("Remove this redirect? The old link will stop working."))
                          return;
                        await callAdmin("admin_delete_redirect", { p_from: r.from });
                        await client.invalidateQueries({ queryKey: ["admin", "admin_seo"] });
                      }}
                    >
                      Remove
                    </button>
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

type Entry = { id: string; title: string; language: Language; status: string; at: string };

export function CalendarScreen() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const query = useAdmin<Entry[]>("admin_calendar", { p_month: `${month}-01` });
  const move = (by: number) => {
    const [y = 0, m = 0] = month.split("-").map(Number);
    setMonth(new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7));
  };
  return (
    <>
      <PageHead title="Publishing calendar">
        <button
          type="button"
          className="ga-btn"
          onClick={() => move(-1)}
          aria-label="Previous month"
        >
          ←
        </button>
        <input
          className="ga-input"
          style={{ width: "auto" }}
          type="month"
          aria-label="Month"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
        <button type="button" className="ga-btn" onClick={() => move(1)} aria-label="Next month">
          →
        </button>
      </PageHead>
      <Load query={query}>
        {(entries) => (
          <ul className="ga-card ga-list">
            {!entries.length && (
              <li className="ga-muted">Nothing published or scheduled this month.</li>
            )}
            {entries.map((e) => (
              <li key={e.id}>
                <span>
                  <strong>{formatDateTime(e.at)}</strong> · <Edit id={e.id}>{e.title}</Edit>{" "}
                  <span className="ga-muted">{e.language.toUpperCase()}</span>
                </span>
                <Status status={e.status} />
              </li>
            ))}
          </ul>
        )}
      </Load>
    </>
  );
}

type Log = { id: number; action: string; entity: string; detail: string; createdAt: string };

export function AuditScreen() {
  const [page, setPage] = useState(1);
  const query = useAdmin<{ total: number; items: Log[] }>("admin_audit", { p_page: page });
  return (
    <>
      <PageHead title="Audit logs" />
      <Load query={query}>
        {({ items, total }) => (
          <div className="ga-card">
            <table className="ga-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Action</th>
                  <th>Item</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => (
                  <tr key={log.id}>
                    <td data-label="When">{formatDateTime(log.createdAt)}</td>
                    <td data-label="Action">{log.action}</td>
                    <td data-label="Item">{log.entity}</td>
                    <td data-label="Detail">{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="ga-actions" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="ga-btn"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Newer
              </button>
              <button
                type="button"
                className="ga-btn"
                disabled={page * 50 >= total}
                onClick={() => setPage(page + 1)}
              >
                Older
              </button>
            </div>
          </div>
        )}
      </Load>
    </>
  );
}

export function useSubmit() {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = (work: () => Promise<string>) => async (event?: FormEvent) => {
    event?.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      setMessage({ ok: true, text: await work() });
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };
  const note = message && (
    <p className={message.ok ? "ga-info" : "ga-alert"} role="status">
      {message.text}
    </p>
  );
  return { busy, submit, note };
}
