import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { ErrorBox, Load, PageHead, Status } from "@/admin/components/ui";
import { LANGUAGES, LANGUAGE_NAMES, type Language } from "@/blog/types";
import { formatDateTime } from "@/blog/utils/date";

const Edit = ({
  id,
  step,
  className,
  title,
  children,
}: {
  id: string;
  step?: number;
  className?: string;
  title?: string;
  children: React.ReactNode;
}) => (
  <Link
    to="/admin/posts/$id/edit"
    params={{ id }}
    search={step ? { step } : {}}
    className={className}
    title={title}
  >
    {children}
  </Link>
);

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
                              <Edit
                                id={version.id}
                                className="ga-title"
                                title={version.title || "Untitled"}
                              >
                                {version.title || "Untitled"}
                              </Edit>{" "}
                              <Status status={version.status} />
                            </span>
                          ) : (
                            <Link
                              to="/admin/posts/create"
                              search={{ group: groupId, lang }}
                              className="ga-btn ga-small"
                              aria-label={`Create ${LANGUAGE_NAMES[lang]} translation of ${
                                Object.values(versions)[0]?.title || "Untitled"
                              }`}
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
