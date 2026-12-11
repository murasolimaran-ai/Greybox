import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { ErrorBox, Load, PageHead, Status } from "@/admin/components/ui";
import type { Taxonomy } from "./TaxonomyScreens";
import { formatDate } from "@/blog/utils/date";

type Row = {
  id: string;
  title: string;
  language: "en" | "tl";
  slug: string;
  status: string;
  category: string | null;
  author: string;
  views: number;
  likes: number;
  publishedAt: string | null;
  updatedAt: string;
  hasChanges: boolean;
};

const STATUSES = ["draft", "scheduled", "published", "unpublished", "archived"];
const TYPES = ["article", "tutorial", "research", "review", "project", "news"];

export function PostsScreen() {
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    language: "",
    category: "",
    contentType: "",
    from: "",
    to: "",
    page: 1,
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const query = useAdmin<{ total: number; items: Row[] }>("admin_list_posts", { p: filters });
  const taxonomy = useAdmin<Taxonomy>("admin_taxonomy");

  const filter = (patch: Partial<typeof filters>) => {
    setFilters({ ...filters, page: 1, ...patch });
    setSelected([]);
  };

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      setSelected([]);
      void client.invalidateQueries({ queryKey: ["admin"] });
    }
  };

  const bulk = (action: "unpublish" | "archive" | "delete") => {
    if (action === "delete" && !confirm(`Delete ${selected.length} article(s) for good?`)) return;
    void run(async () => {
      for (const id of selected) {
        if (action === "delete") await callAdmin("admin_delete_post", { p_id: id });
        else await callAdmin("admin_publish", { p_id: id, p_action: action });
      }
    });
  };

  const select = (key: keyof typeof filters, label: string, options: [string, string][]) => (
    <select
      className="ga-input"
      style={{ width: "auto" }}
      aria-label={label}
      value={filters[key]}
      onChange={(e) => filter({ [key]: e.target.value })}
    >
      <option value="">{label}: all</option>
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <PageHead title="All blog posts">
        <Link to="/admin/posts/create" className="ga-btn ga-primary">
          Create blog
        </Link>
      </PageHead>

      <div className="ga-card ga-actions">
        <input
          className="ga-input"
          style={{ maxWidth: 260 }}
          type="search"
          placeholder="Search title or slug"
          aria-label="Search title or slug"
          value={filters.q}
          onChange={(e) => filter({ q: e.target.value })}
        />
        {select(
          "status",
          "Status",
          STATUSES.map((s) => [s, s]),
        )}
        {select("language", "Language", [
          ["en", "English"],
          ["tl", "Tanglish"],
        ])}
        {select(
          "category",
          "Category",
          (taxonomy.data?.categories ?? []).map((c) => [c.id, c.name]),
        )}
        {select(
          "contentType",
          "Type",
          TYPES.map((t) => [t, t]),
        )}
        <label className="ga-muted">
          Updated from{" "}
          <input
            className="ga-input"
            style={{ width: "auto" }}
            type="date"
            value={filters.from}
            onChange={(e) => filter({ from: e.target.value })}
          />
        </label>
        <label className="ga-muted">
          to{" "}
          <input
            className="ga-input"
            style={{ width: "auto" }}
            type="date"
            value={filters.to}
            onChange={(e) => filter({ to: e.target.value })}
          />
        </label>
      </div>

      <ErrorBox error={error} />
      {selected.length > 0 && (
        <div className="ga-info ga-actions">
          {selected.length} selected
          <button
            type="button"
            className="ga-btn ga-small"
            disabled={busy}
            onClick={() => bulk("unpublish")}
          >
            Unpublish
          </button>
          <button
            type="button"
            className="ga-btn ga-small"
            disabled={busy}
            onClick={() => bulk("archive")}
          >
            Archive
          </button>
          <button
            type="button"
            className="ga-btn ga-small ga-danger"
            disabled={busy}
            onClick={() => bulk("delete")}
          >
            Delete
          </button>
        </div>
      )}

      <Load query={query}>
        {({ items, total }) =>
          items.length ? (
            <div className="ga-card">
              <table className="ga-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Lang</th>
                    <th>Author</th>
                    <th>Status</th>
                    <th>Views / likes</th>
                    <th>Published</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => {
                    const live = row.status === "published" || row.status === "scheduled";
                    return (
                      <tr key={row.id}>
                        <td data-label="Title">
                          <div>
                            <label className="ga-check" style={{ marginRight: 4, minHeight: 0 }}>
                              <input
                                type="checkbox"
                                aria-label={`Select ${row.title}`}
                                checked={selected.includes(row.id)}
                                onChange={(e) =>
                                  setSelected(
                                    e.target.checked
                                      ? [...selected, row.id]
                                      : selected.filter((id) => id !== row.id),
                                  )
                                }
                              />
                            </label>
                            <Link to="/admin/posts/$id/edit" params={{ id: row.id }}>
                              <strong>{row.title || "Untitled"}</strong>
                            </Link>
                            {row.hasChanges && <div className="ga-muted">Unpublished changes</div>}
                            <div className="ga-actions" style={{ marginTop: 6 }}>
                              <Link
                                to="/admin/posts/$id/edit"
                                params={{ id: row.id }}
                                className="ga-btn ga-small"
                              >
                                Edit
                              </Link>
                              <Link
                                to="/admin/posts/$id/edit"
                                params={{ id: row.id }}
                                search={{ step: 4 }}
                                className="ga-btn ga-small"
                              >
                                Preview
                              </Link>
                              <button
                                type="button"
                                className="ga-btn ga-small"
                                disabled={busy}
                                onClick={() =>
                                  void run(async () => {
                                    const id = await callAdmin<string>("admin_duplicate_post", {
                                      p_id: row.id,
                                    });
                                    await navigate({ to: "/admin/posts/$id/edit", params: { id } });
                                  })
                                }
                              >
                                Duplicate
                              </button>
                              {(!live || row.hasChanges) && (
                                <Link
                                  to="/admin/posts/$id/edit"
                                  params={{ id: row.id }}
                                  search={{ step: 7 }}
                                  className="ga-btn ga-small"
                                >
                                  {row.status === "published" ? "Update" : "Publish"}
                                </Link>
                              )}
                              <button
                                type="button"
                                className="ga-btn ga-small"
                                disabled={busy}
                                onClick={() =>
                                  void run(() =>
                                    callAdmin("admin_publish", {
                                      p_id: row.id,
                                      p_action: live
                                        ? "unpublish"
                                        : row.status === "archived"
                                          ? "restore"
                                          : "archive",
                                    }),
                                  )
                                }
                              >
                                {live
                                  ? "Unpublish"
                                  : row.status === "archived"
                                    ? "Restore"
                                    : "Archive"}
                              </button>
                              <button
                                type="button"
                                className="ga-btn ga-small ga-danger"
                                disabled={busy}
                                onClick={() => {
                                  if (confirm(`Delete "${row.title}" for good?`)) {
                                    void run(() =>
                                      callAdmin("admin_delete_post", { p_id: row.id }),
                                    );
                                  }
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </td>
                        <td data-label="Category">{row.category ?? "—"}</td>
                        <td data-label="Language">{row.language.toUpperCase()}</td>
                        <td data-label="Author">{row.author}</td>
                        <td data-label="Status">
                          <Status status={row.status} />
                        </td>
                        <td data-label="Views / likes">
                          {row.views} / {row.likes}
                        </td>
                        <td data-label="Published">{formatDate(row.publishedAt)}</td>
                        <td data-label="Updated">{formatDate(row.updatedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {total > 20 && (
                <div className="ga-actions" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="ga-btn"
                    disabled={filters.page === 1}
                    onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                  >
                    Previous
                  </button>
                  <span className="ga-muted">
                    Page {filters.page} of {Math.ceil(total / 20)}
                  </span>
                  <button
                    type="button"
                    className="ga-btn"
                    disabled={filters.page * 20 >= total}
                    onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="ga-card ga-muted">No articles match.</p>
          )
        }
      </Load>
    </>
  );
}
