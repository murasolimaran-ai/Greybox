/** Five steps: article, audience, preview, schedule, confirm. Nothing sends before step 5. */
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { errorText, useAdmin } from "@/admin/components/api";
import { ErrorBox, Field, Load, PageHead } from "@/admin/components/ui";
import { createCampaign, previewEmail, sendTestEmail } from "@/admin/server/newsletter.functions";
import type { EmailArticle } from "@/blog/server/newsletter/template";
import { formatDate, formatDateTime } from "@/blog/utils/date";
import { mediaUrl } from "@/blog/utils/media";
import { SITE_URL } from "@/lib/seo";
import { AUDIENCE_LABELS, LANGUAGE_LABELS, SendingNotice } from "./CampaignScreens";
import type { Taxonomy } from "./TaxonomyScreens";

type Sendable = {
  groupId: string;
  publishedAt: string;
  versions: EmailArticle[];
  campaigns: { name: string; type: string; createdAt: string }[];
};
type Settings = {
  firstBatch: number;
  batchSize: number;
  intervalHours: number;
  dailyLimit: number;
  quotaLeft: number;
};
type Mode = "all" | "en" | "tl" | "both" | "categories" | "custom";

const STEPS = ["Article", "Audience", "Preview", "Schedule", "Confirm"];

/** Planned sizes and times for a number of emails. */
export function planBatches(total: number, first: number, size: number, hours: number, now: Date) {
  const batches: { number: number; recipients: number; at: Date }[] = [];
  let left = total;
  while (left > 0) {
    const number = batches.length + 1;
    const recipients = Math.min(left, number === 1 ? first : size);
    batches.push({
      number,
      recipients,
      at: new Date(now.getTime() + (number - 1) * hours * 3_600_000),
    });
    left -= recipients;
  }
  return batches;
}

function ArticleStep({
  selected,
  onSelect,
}: {
  selected: Sendable | null;
  onSelect: (article: Sendable) => void;
}) {
  const [q, setQ] = useState("");
  const query = useAdmin<Sendable[]>("admin_sendable", { p_q: q });
  return (
    <>
      <input
        className="ga-input"
        type="search"
        placeholder="Search published articles"
        aria-label="Search published articles"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ maxWidth: 320, marginBottom: 12 }}
      />
      <Load query={query}>
        {(items) =>
          items.length ? (
            <>
              {items.map((item) => {
                const main = item.versions[0]!;
                return (
                  <button
                    key={item.groupId}
                    type="button"
                    className="ga-choice"
                    aria-pressed={selected?.groupId === item.groupId}
                    onClick={() => onSelect(item)}
                  >
                    {main.image ? (
                      <img className="ga-thumb" src={mediaUrl(main.image)} alt="" />
                    ) : (
                      <span className="ga-thumb" />
                    )}
                    <span>
                      <strong>{main.title}</strong>
                      <br />
                      <span className="ga-muted">
                        {main.category} ·{" "}
                        {item.versions.map((v) => LANGUAGE_LABELS[v.language]).join(" + ")} ·{" "}
                        {formatDate(item.publishedAt)}
                        <br />
                        {item.versions
                          .map((v) => `${SITE_URL}/blog/${v.language}/${v.slug}`)
                          .join("  ")}
                      </span>
                    </span>
                  </button>
                );
              })}
            </>
          ) : (
            <p className="ga-muted">No published article matches.</p>
          )
        }
      </Load>
    </>
  );
}

function CustomPicker({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const query = useAdmin<{ items: { id: string; email: string; name: string }[] }>(
    "admin_subscribers",
    { p: { q, status: "active", size: 100 } },
  );
  return (
    <>
      <input
        className="ga-input"
        type="search"
        placeholder="Search subscribers"
        aria-label="Search subscribers"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ maxWidth: 320 }}
      />
      <p className="ga-muted">{ids.length} chosen. Search to find more than the first 100.</p>
      <Load query={query}>
        {({ items }) => (
          <div className="ga-scroll">
            {items.map((s) => (
              <label key={s.id} className="ga-check" style={{ display: "flex" }}>
                <input
                  type="checkbox"
                  checked={ids.includes(s.id)}
                  onChange={(e) =>
                    onChange(e.target.checked ? [...ids, s.id] : ids.filter((i) => i !== s.id))
                  }
                />
                {s.email} {s.name && <span className="ga-muted">{s.name}</span>}
              </label>
            ))}
          </div>
        )}
      </Load>
    </>
  );
}

export function NewsletterWizard({ groupId }: { groupId?: string | undefined }) {
  const settings = useAdmin<Settings>("admin_newsletter_settings");
  // When opened from an article, look it up so it is already chosen.
  const all = useAdmin<Sendable[]>("admin_sendable", { p_q: "" });
  const preselected = all.data?.find((a) => a.groupId === groupId) ?? null;
  return (
    <>
      <PageHead title="Send Newsletter" />
      <SendingNotice />
      <Load query={settings}>
        {(s) =>
          groupId && all.isPending ? (
            <p className="ga-muted">Loading…</p>
          ) : (
            <Wizard settings={s} initial={preselected} />
          )
        }
      </Load>
    </>
  );
}

function Wizard({ settings, initial }: { settings: Settings; initial: Sendable | null }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const taxonomy = useAdmin<Taxonomy>("admin_taxonomy");
  const [step, setStep] = useState(initial ? 1 : 0);
  const [article, setArticle] = useState(initial);
  const [languages, setLanguages] = useState<string[]>(
    initial ? initial.versions.map((v) => v.language) : [],
  );
  const [mode, setMode] = useState<Mode>("all");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [subscriberIds, setSubscriberIds] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [intro, setIntro] = useState("");
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [testTo, setTestTo] = useState("");
  const [plan, setPlan] = useState({
    firstBatch: settings.firstBatch,
    batchSize: settings.batchSize,
    intervalHours: settings.intervalHours,
    ordering: "oldest" as "oldest" | "newest",
  });
  const [confirmed, setConfirmed] = useState(false);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  // One key per wizard, so a double click cannot create two campaigns.
  const [clientKey] = useState(() => crypto.randomUUID());

  const versions = article?.versions.filter((v) => languages.includes(v.language)) ?? [];
  const translationIds = versions.map((v) => v.translationId);
  const audience = { mode, categoryIds, subscriberIds };
  const count = useAdmin<{ emails: number; subscribers: number }>("admin_audience_count", {
    p: { translationIds, audience },
  });
  const emails = translationIds.length ? (count.data?.emails ?? 0) : 0;
  const batches = planBatches(
    emails,
    plan.firstBatch,
    plan.batchSize,
    plan.intervalHours,
    new Date(),
  );
  const ready = [translationIds.length > 0, emails > 0, true, plan.firstBatch > 0, confirmed];

  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const loadPreview = (translationId: string, text = intro) =>
    attempt(async () => setPreview(await previewEmail({ data: { translationId, intro: text } })));

  const go = (next: number) => {
    setStep(next);
    setError("");
    setNote("");
    if (next === 2 && translationIds[0]) void loadPreview(translationIds[0]);
  };

  const send = () =>
    attempt(async () => {
      const result = await createCampaign({
        data: { name, translationIds, audience, intro, clientKey, confirmDuplicate, ...plan },
      });
      void client.invalidateQueries({ queryKey: ["admin"] });
      if (result.problem) {
        alert(`The campaign was created, but sending has not started: ${result.problem}`);
      }
      await navigate({ to: "/admin/campaigns/$id", params: { id: result.id } });
    });

  const number = (
    key: "firstBatch" | "batchSize" | "intervalHours",
    label: string,
    max: number,
  ) => (
    <Field label={label}>
      <input
        className="ga-input"
        type="number"
        min={1}
        max={max}
        value={plan[key] || ""}
        onChange={(e) =>
          setPlan({ ...plan, [key]: Math.min(max, Math.max(0, Math.floor(+e.target.value))) })
        }
      />
    </Field>
  );

  const Schedule = () => (
    <table className="ga-table">
      <thead>
        <tr>
          <th>Batch</th>
          <th>Emails</th>
          <th>Sending time (India)</th>
        </tr>
      </thead>
      <tbody>
        {batches.slice(0, 12).map((b) => (
          <tr key={b.number}>
            <td data-label="Batch">Batch {b.number}</td>
            <td data-label="Emails">{b.recipients}</td>
            <td data-label="Time">
              {b.number === 1 ? "Immediately" : formatDateTime(b.at.toISOString())}
            </td>
          </tr>
        ))}
        {batches.length > 12 && (
          <tr>
            <td data-label="More" colSpan={3}>
              …{batches.length - 12} more. Last batch{" "}
              {formatDateTime(batches.at(-1)!.at.toISOString())}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );

  const tooBig = Math.max(plan.firstBatch, plan.batchSize) > settings.dailyLimit;

  return (
    <>
      <div className="ga-steps">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-current={i === step ? "step" : undefined}
            disabled={i > step && !ready.slice(0, i).every(Boolean)}
            onClick={() => go(i)}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>
      <ErrorBox error={error} />
      {note && (
        <p className="ga-info" role="status">
          {note}
        </p>
      )}

      <section className="ga-card">
        {step === 0 && (
          <ArticleStep
            selected={article}
            onSelect={(item) => {
              setArticle(item);
              setLanguages(item.versions.map((v) => v.language));
              setConfirmDuplicate(false);
              setConfirmed(false);
            }}
          />
        )}
        {article && step === 0 && (
          <div style={{ marginTop: 10 }}>
            {article.versions.map((v) => (
              <label key={v.language} className="ga-check">
                <input
                  type="checkbox"
                  checked={languages.includes(v.language)}
                  onChange={(e) =>
                    setLanguages(
                      e.target.checked
                        ? [...languages, v.language]
                        : languages.filter((l) => l !== v.language),
                    )
                  }
                />
                Send the {LANGUAGE_LABELS[v.language]} version
              </label>
            ))}
          </div>
        )}

        {step === 1 && (
          <>
            <Field label="Who should receive it">
              <select
                className="ga-input"
                value={mode}
                onChange={(e) => setMode(e.target.value as Mode)}
              >
                {Object.entries(AUDIENCE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            {mode === "categories" && (
              <>
                <p className="ga-muted">People who subscribed from these categories.</p>
                {taxonomy.data?.categories.map((c) => (
                  <label key={c.id} className="ga-check">
                    <input
                      type="checkbox"
                      checked={categoryIds.includes(c.id)}
                      onChange={(e) =>
                        setCategoryIds(
                          e.target.checked
                            ? [...categoryIds, c.id]
                            : categoryIds.filter((i) => i !== c.id),
                        )
                      }
                    />
                    {c.name}
                  </label>
                ))}
              </>
            )}
            {mode === "custom" && <CustomPicker ids={subscriberIds} onChange={setSubscriberIds} />}
            <p className="ga-info" role="status">
              {count.isPending ? (
                "Counting…"
              ) : (
                <>
                  <strong>{emails}</strong> email(s) to {count.data?.subscribers ?? 0}{" "}
                  subscriber(s). Unsubscribed, suppressed and bounced addresses are left out, and
                  each person only gets their language.
                </>
              )}
            </p>
          </>
        )}

        {step === 2 && (
          <>
            <Field label="Campaign name (only you see it)">
              <input
                className="ga-input"
                maxLength={200}
                value={name}
                placeholder={versions[0]?.title}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field
              label="Introduction (optional)"
              hint="Shown above the article in this email only. The article is not changed."
            >
              <textarea
                className="ga-input"
                maxLength={1000}
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
              />
            </Field>
            <div className="ga-actions" style={{ marginBottom: 10 }}>
              {versions.map((v) => (
                <button
                  key={v.language}
                  type="button"
                  className="ga-btn ga-small"
                  disabled={busy}
                  onClick={() => void loadPreview(v.translationId)}
                >
                  Preview {LANGUAGE_LABELS[v.language]}
                </button>
              ))}
            </div>
            {preview && (
              <>
                <p className="ga-muted">Subject: {preview.subject}</p>
                <iframe
                  className="ga-email-preview"
                  title="Email preview"
                  sandbox=""
                  srcDoc={preview.html}
                />
              </>
            )}
            <div className="ga-actions" style={{ marginTop: 12 }}>
              <input
                className="ga-input"
                style={{ maxWidth: 300 }}
                type="email"
                placeholder="Send a test to…"
                aria-label="Test email address"
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
              />
              <button
                type="button"
                className="ga-btn"
                disabled={busy || !testTo || !translationIds[0]}
                onClick={() =>
                  void attempt(async () => {
                    const result = await sendTestEmail({
                      data: { translationId: translationIds[0]!, intro, to: testTo },
                    });
                    if (result.ok) setNote(result.message);
                    else setError(result.message);
                  })
                }
              >
                Send test email
              </button>
              <span className="ga-muted">A test goes to this one address only.</span>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="ga-two">
              {number("firstBatch", "First batch (sent immediately)", 1000)}
              {number("batchSize", "Each following batch", 1000)}
              {number("intervalHours", "Hours between batches", 720)}
              <Field label="Order">
                <select
                  className="ga-input"
                  value={plan.ordering}
                  onChange={(e) =>
                    setPlan({ ...plan, ordering: e.target.value as "oldest" | "newest" })
                  }
                >
                  <option value="oldest">Oldest subscribers first</option>
                  <option value="newest">Newest subscribers first</option>
                </select>
              </Field>
            </div>
            {tooBig && (
              <p className="ga-info ga-warn">
                A batch is larger than the daily limit of {settings.dailyLimit}. The rest of it
                waits for the next day.
              </p>
            )}
            <Schedule />
          </>
        )}

        {step === 4 && (
          <>
            <dl className="ga-facts">
              {(
                [
                  ["Article", versions[0]?.title ?? "—"],
                  ["Language", versions.map((v) => LANGUAGE_LABELS[v.language]).join(" + ")],
                  ["Audience", AUDIENCE_LABELS[mode]],
                  ["Emails", emails],
                  ["First batch", plan.firstBatch],
                  ["Following batches", plan.batchSize],
                  ["Interval", `${plan.intervalHours} hours`],
                  ["Can send today", settings.quotaLeft],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <h2 style={{ marginTop: 16 }}>Schedule</h2>
            <Schedule />
            {article && article.campaigns.length > 0 && (
              <div className="ga-info ga-warn" style={{ marginTop: 12 }}>
                <strong>This article already has a newsletter:</strong>
                {article.campaigns.map((c) => (
                  <div key={c.createdAt}>
                    {c.type === "AUTO_PUBLISH" ? "Automatic" : "Manual"} · {c.name} ·{" "}
                    {formatDateTime(c.createdAt)}
                  </div>
                ))}
                <label className="ga-check">
                  <input
                    type="checkbox"
                    checked={confirmDuplicate}
                    onChange={(e) => setConfirmDuplicate(e.target.checked)}
                  />
                  Send it again anyway
                </label>
              </div>
            )}
            <label className="ga-check" style={{ marginTop: 12 }}>
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              I have checked the preview and want to send this to {emails} recipient(s)
            </label>
          </>
        )}

        <div className="ga-actions" style={{ marginTop: 18 }}>
          {step > 0 && (
            <button type="button" className="ga-btn" onClick={() => go(step - 1)}>
              Back
            </button>
          )}
          {step < 4 ? (
            <button
              type="button"
              className="ga-btn ga-primary"
              disabled={!ready[step]}
              onClick={() => go(step + 1)}
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              className="ga-btn ga-primary"
              disabled={
                busy ||
                !confirmed ||
                emails === 0 ||
                !plan.batchSize ||
                !plan.intervalHours ||
                (Boolean(article?.campaigns.length) && !confirmDuplicate)
              }
              onClick={() => void send()}
            >
              {busy ? "Starting…" : "Confirm and start sending"}
            </button>
          )}
        </div>
      </section>
    </>
  );
}
