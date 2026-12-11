import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { errorText, useAdmin } from "@/admin/components/api";
import { ErrorBox, Load, PageHead, Pager, Status } from "@/admin/components/ui";
import { campaignAction, sendingStatus } from "@/admin/server/newsletter.functions";
import { formatDateTime } from "@/blog/utils/date";

export type Campaign = {
  id: string;
  name: string;
  type: "AUTO_PUBLISH" | "MANUAL_NEWSLETTER";
  language: "en" | "tl" | "both";
  status: "active" | "paused" | "completed" | "cancelled";
  holdReason: string;
  audience: { mode?: string };
  eligible: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  article: string;
  batches: number;
  currentBatch: number | null;
  nextAt: string | null;
  queued: number;
  sent: number;
  delivered: number;
  failed: number;
  bounced: number;
  suppressed: number;
};

export const LANGUAGE_LABELS = { en: "English", tl: "Tanglish", both: "Both versions" };
export const AUDIENCE_LABELS: Record<string, string> = {
  all: "All active subscribers",
  en: "English subscribers",
  tl: "Tanglish subscribers",
  both: "Both-language subscribers",
  categories: "Selected categories",
  custom: "Chosen subscribers",
};
const TYPE_LABELS = { AUTO_PUBLISH: "Automatic", MANUAL_NEWSLETTER: "Manual" };

export function SendingNotice() {
  const query = useQuery({
    queryKey: ["admin", "sending-status"],
    queryFn: () => sendingStatus(),
    retry: false,
  });
  if (!query.data?.length) return null;
  return (
    <p className="ga-info ga-warn">
      Newsletter setup is not complete on this server. Missing: {query.data.join(", ")}. See
      docs/NEWSLETTER_SETUP.md.
    </p>
  );
}

const progress = (c: Campaign) =>
  c.eligible ? Math.round(((c.eligible - c.queued) / c.eligible) * 100) : 100;

export function CampaignsScreen() {
  const [page, setPage] = useState(1);
  const query = useAdmin<{ total: number; quotaLeft: number; items: Campaign[] }>(
    "admin_campaigns",
    { p_page: page },
  );
  return (
    <>
      <PageHead title="Newsletter campaigns">
        <Link to="/admin/campaigns/new" className="ga-btn ga-primary">
          Send Newsletter
        </Link>
      </PageHead>
      <SendingNotice />
      <Load query={query}>
        {({ items, total, quotaLeft }) => (
          <>
            <p className="ga-muted" style={{ marginBottom: 10 }}>
              {quotaLeft} email(s) can still be sent today. The limit resets at 05:30 India time.
            </p>
            {items.length ? (
              <div className="ga-card ga-wide">
                <table className="ga-table">
                  <thead>
                    <tr>
                      <th>Campaign</th>
                      <th>Language</th>
                      <th>Created / started / completed</th>
                      <th>Recipients</th>
                      <th>Queued</th>
                      <th>Sent</th>
                      <th>Delivered</th>
                      <th>Failed</th>
                      <th>Bounced</th>
                      <th>Suppressed</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((c) => (
                      <tr key={c.id}>
                        <td data-label="Campaign">
                          <span>
                            <Link to="/admin/campaigns/$id" params={{ id: c.id }}>
                              <strong>{c.name}</strong>
                            </Link>
                            <br />
                            <span className="ga-muted">
                              {TYPE_LABELS[c.type]} · {c.article}
                            </span>
                          </span>
                        </td>
                        <td data-label="Language">{LANGUAGE_LABELS[c.language]}</td>
                        <td data-label="Dates">
                          <span className="ga-muted">
                            {formatDateTime(c.createdAt)}
                            <br />
                            {formatDateTime(c.startedAt)}
                            <br />
                            {formatDateTime(c.completedAt)}
                          </span>
                        </td>
                        <td data-label="Recipients">{c.eligible}</td>
                        <td data-label="Queued">{c.queued}</td>
                        <td data-label="Sent">{c.sent}</td>
                        <td data-label="Delivered">{c.delivered}</td>
                        <td data-label="Failed">{c.failed}</td>
                        <td data-label="Bounced">{c.bounced}</td>
                        <td data-label="Suppressed">{c.suppressed}</td>
                        <td data-label="Status">
                          <Status status={c.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pager page={page} size={20} total={total} onPage={setPage} />
              </div>
            ) : (
              <p className="ga-card ga-muted">No newsletter has been created yet.</p>
            )}
          </>
        )}
      </Load>
    </>
  );
}

type Detail = Campaign & {
  batchList: {
    number: number;
    status: string;
    scheduledAt: string;
    startedAt: string | null;
    completedAt: string | null;
    recipients: number;
    sent: number;
    delivered: number;
    failed: number;
  }[];
  recipients: {
    total: number;
    items: {
      id: string;
      email: string;
      language: string;
      status: string;
      batch: number;
      sentAt: string | null;
      deliveredAt: string | null;
      error: string;
      messageId: string | null;
    }[];
  };
};

const RECIPIENT_STATUSES = [
  "queued",
  "sending",
  "sent",
  "delivered",
  "soft_bounced",
  "hard_bounced",
  "failed",
  "unknown",
  "suppressed",
  "unsubscribed",
  "cancelled",
];

function batchState(c: Detail, batch: Detail["batchList"][number]) {
  if (batch.status === "completed") return "Completed";
  if (batch.status === "cancelled") return "Cancelled";
  if (c.status === "paused") return "Paused";
  if (batch.status === "sending") return "Sending";
  const next = c.batchList.find((b) => b.status === "scheduled" || b.status === "sending");
  return next?.number === batch.number ? "Scheduled" : "Waiting";
}

type Action = "pause" | "resume" | "cancel" | "retry" | "send";

export function CampaignScreen({ id }: { id: string }) {
  const [batch, setBatch] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const client = useQueryClient();
  const query = useAdmin<Detail | null>("admin_campaign", {
    p_id: id,
    p_batch: batch,
    p_status: status,
    p_page: page,
  });

  const act = async (action: Action, ask?: string) => {
    if (ask && !confirm(ask)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await campaignAction({ data: { id, action } });
      if (result.problem) setError(result.problem);
      else if (result.sent) setMessage(`${result.sent} email(s) handed to the email service.`);
      else if (action === "send") setMessage("Nothing is due right now.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      void client.invalidateQueries({ queryKey: ["admin"] });
    }
  };
  const button = (label: string, action: Action, ask?: string, extra = "") => (
    <button
      type="button"
      className={`ga-btn ${extra}`}
      disabled={busy}
      onClick={() => void act(action, ask)}
    >
      {label}
    </button>
  );

  return (
    <>
      <PageHead title="Campaign">
        <button
          type="button"
          className="ga-btn"
          onClick={() => void client.invalidateQueries({ queryKey: ["admin"] })}
        >
          Refresh
        </button>
        <Link to="/admin/campaigns" className="ga-btn">
          All campaigns
        </Link>
      </PageHead>
      <SendingNotice />
      <ErrorBox error={error} />
      {message && (
        <p className="ga-info" role="status">
          {message}
        </p>
      )}
      <Load query={query}>
        {(c) =>
          !c ? (
            <p className="ga-card ga-muted">This campaign does not exist.</p>
          ) : (
            <>
              <section className="ga-card">
                <h2>
                  {c.name} <Status status={c.status} />
                </h2>
                {c.holdReason && <p className="ga-info ga-warn">{c.holdReason}</p>}
                <dl className="ga-facts">
                  {(
                    [
                      ["Article", c.article],
                      ["Type", TYPE_LABELS[c.type]],
                      ["Language", LANGUAGE_LABELS[c.language]],
                      ["Audience", AUDIENCE_LABELS[c.audience.mode ?? "all"]],
                      ["Eligible emails", c.eligible],
                      ["Total batches", c.batches],
                      ["Current batch", c.currentBatch ?? "—"],
                      ["Next batch", formatDateTime(c.nextAt)],
                      ["Sent", c.sent],
                      ["Delivered", c.delivered],
                      ["Failed", c.failed],
                      ["Bounced", c.bounced],
                      ["Remaining", c.queued],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="ga-progress" role="img" aria-label={`${progress(c)}% processed`}>
                  <i style={{ width: `${progress(c)}%` }} />
                </div>
                <div className="ga-actions" style={{ marginTop: 12 }}>
                  {c.status === "active" && button("Pause campaign", "pause")}
                  {c.status === "paused" && button("Resume campaign", "resume")}
                  {c.status === "active" && button("Send due now", "send")}
                  {c.failed > 0 &&
                    c.status !== "cancelled" &&
                    button("Retry failed emails", "retry")}
                  {(c.status === "active" || c.status === "paused") &&
                    button(
                      "Cancel remaining batches",
                      "cancel",
                      "Stop all unsent emails? Emails already sent cannot be recalled.",
                      "ga-danger",
                    )}
                </div>
              </section>

              <div className="ga-batches">
                {c.batchList.map((b) => (
                  <button
                    key={b.number}
                    type="button"
                    className="ga-metric"
                    aria-pressed={batch === null || batch === b.number}
                    onClick={() => {
                      setBatch(batch === b.number ? null : b.number);
                      setPage(1);
                    }}
                  >
                    <strong style={{ fontSize: "1rem" }}>
                      Batch {b.number} – {batchState(c, b)}
                    </strong>
                    <span>
                      {b.recipients} recipient(s) · {b.sent} sent · {b.delivered} delivered ·{" "}
                      {b.failed} failed
                    </span>
                    <span>
                      {b.startedAt
                        ? `Started ${formatDateTime(b.startedAt)}`
                        : `Planned ${formatDateTime(b.scheduledAt)}`}
                    </span>
                  </button>
                ))}
              </div>

              <section className="ga-card ga-wide">
                <div className="ga-head">
                  <h2 style={{ margin: 0 }}>
                    Recipients{batch ? ` in batch ${batch}` : ""} ({c.recipients.total})
                  </h2>
                  <select
                    className="ga-input ga-auto"
                    aria-label="Delivery status"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">All statuses</option>
                    <option value="problems">Failed and bounced</option>
                    {RECIPIENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
                <table className="ga-table">
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Lang</th>
                      <th>Batch</th>
                      <th>Status</th>
                      <th>Sent</th>
                      <th>Delivered</th>
                      <th>Provider ID / error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.recipients.items.map((r) => (
                      <tr key={r.id}>
                        <td data-label="Email">{r.email}</td>
                        <td data-label="Language">{r.language.toUpperCase()}</td>
                        <td data-label="Batch">{r.batch}</td>
                        <td data-label="Status">
                          <Status status={r.status.replace("_", " ")} />
                        </td>
                        <td data-label="Sent">{formatDateTime(r.sentAt)}</td>
                        <td data-label="Delivered">{formatDateTime(r.deliveredAt)}</td>
                        <td data-label="Detail">
                          <span className="ga-muted">{r.error || r.messageId || "—"}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pager page={page} size={50} total={c.recipients.total} onPage={setPage} />
              </section>
            </>
          )
        }
      </Load>
    </>
  );
}
