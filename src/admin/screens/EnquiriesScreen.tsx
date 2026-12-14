import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { callAdmin, useAdmin } from "@/admin/components/api";
import { Dialog, ErrorBox, Load, PageHead, Pager, Status } from "@/admin/components/ui";
import { FIRST_VIEW } from "@/admin/enquiries";
import { formatDateTime } from "@/blog/utils/date";

type Enquiry = {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  source: string;
  status: "new" | "contacted" | "closed";
  createdAt: string;
};

const STATUSES = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["closed", "Closed"],
] as const;

const clamp = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
  overflowWrap: "anywhere",
  maxWidth: 340,
} as const;

export function EnquiriesScreen() {
  const client = useQueryClient();
  const [filters, setFilters] = useState(FIRST_VIEW);
  const [openId, setOpenId] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const query = useAdmin<{ total: number; newCount: number; items: Enquiry[] }>("admin_enquiries", {
    p: filters,
  });
  const open = query.data?.items.find((item) => item.id === openId);

  const act = async (id: string, action: string) => {
    setBusy(true);
    setError(null);
    try {
      await callAdmin("admin_enquiry_action", { p_id: id, p_action: action });
      if (action === "delete") setOpenId("");
      await client.invalidateQueries({ queryKey: ["admin", "admin_enquiries"] });
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Enquiries" />
      <p className="ga-muted" style={{ marginBottom: 14 }}>
        Messages from the contact form on the portfolio website, newest first.
      </p>

      <div className="ga-card ga-actions">
        <input
          className="ga-input"
          style={{ maxWidth: 280 }}
          type="search"
          placeholder="Search"
          aria-label="Search name, number, email or description"
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, page: 1, q: e.target.value })}
        />
        <select
          className="ga-input ga-auto"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, page: 1, status: e.target.value })}
        >
          <option value="">All statuses</option>
          {STATUSES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <Load query={query}>
        {({ items, total }) =>
          items.length ? (
            <div className="ga-card">
              <table className="ga-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Mobile</th>
                    <th>Email</th>
                    <th>Project description</th>
                    <th>Received</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} data-new={item.status === "new"}>
                      <td data-label="Name">{item.name}</td>
                      <td data-label="Mobile">{item.phone || "—"}</td>
                      <td data-label="Email" style={{ overflowWrap: "anywhere" }}>
                        {item.email || "—"}
                      </td>
                      <td data-label="Description">
                        <span style={clamp}>{item.message}</span>
                      </td>
                      <td data-label="Received">{formatDateTime(item.createdAt)}</td>
                      <td data-label="Status">
                        <Status status={item.status} />
                      </td>
                      <td data-label="Actions">
                        <button
                          type="button"
                          className="ga-btn ga-small"
                          aria-label={`Open the enquiry from ${item.name}`}
                          onClick={() => {
                            setError(null);
                            setOpenId(item.id);
                          }}
                        >
                          Open
                        </button>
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
            <p className="ga-card ga-muted">
              {filters.q || filters.status ? "No enquiries match." : "No enquiries yet."}
            </p>
          )
        }
      </Load>

      {open && (
        <Dialog title={`Enquiry from ${open.name}`} onClose={() => setOpenId("")}>
          <EnquiryDetail item={open} busy={busy} error={error} onAction={act} />
        </Dialog>
      )}
    </>
  );
}

function EnquiryDetail({
  item,
  busy,
  error,
  onAction,
}: {
  item: Enquiry;
  busy: boolean;
  error: unknown;
  onAction: (id: string, action: string) => Promise<void>;
}) {
  const rows = [
    ["Mobile", item.phone || "Not given"],
    ["Email", item.email || "Not given"],
    ["Received", formatDateTime(item.createdAt)],
    ["Sent from page", item.source || "Unknown"],
  ];
  return (
    <>
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "auto minmax(0, 1fr)",
          gap: "8px 18px",
          margin: "4px 0 16px",
        }}
      >
        {rows.map(([label, value]) => (
          <div key={label} style={{ display: "contents" }}>
            <dt className="ga-muted">{label}</dt>
            <dd style={{ margin: 0, overflowWrap: "anywhere" }}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="ga-muted">Project description</p>
      <p
        style={{
          margin: "6px 0 18px",
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          maxHeight: "40vh",
          overflowY: "auto",
        }}
      >
        {item.message}
      </p>

      <div className="ga-actions">
        {item.phone && (
          <>
            <a className="ga-btn ga-small" href={`tel:${item.phone}`}>
              Call
            </a>
            <a
              className="ga-btn ga-small"
              href={`https://wa.me/${item.phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          </>
        )}
        {item.email && (
          <a className="ga-btn ga-small" href={`mailto:${encodeURIComponent(item.email)}`}>
            Email
          </a>
        )}
        <select
          className="ga-input ga-auto"
          aria-label="Status"
          value={item.status}
          disabled={busy}
          onChange={(e) => void onAction(item.id, e.target.value)}
        >
          {STATUSES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="ga-btn ga-small ga-danger"
          disabled={busy}
          onClick={() => {
            if (window.confirm(`Delete the enquiry from ${item.name}? This can't be undone.`)) {
              void onAction(item.id, "delete");
            }
          }}
        >
          Delete
        </button>
      </div>
      <ErrorBox error={error} />
    </>
  );
}
