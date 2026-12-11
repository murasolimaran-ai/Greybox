import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { ErrorBox, Load, Menu, PageHead, Pager, Status } from "@/admin/components/ui";
import { dropBackup } from "@/admin/editor/useAutosave";
import { assetThumb } from "@/admin/media/MediaPicker";
import type { Asset } from "@/blog/types";
import type { Taxonomy } from "./TaxonomyScreens";
import { formatDate } from "@/blog/utils/date";

type Row = {
  id: string;
  groupId: string;
  thumbnail: Asset | null;
  visible: boolean;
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

  const bulk = (action: "unpublish" | "archive" | "restore" | "delete") => {
    if (action === "delete" && !confirm(`Delete ${selected.length} article(s) for good?`)) return;
    void run(async () => {
      for (const id of selected) {
        if (action === "delete") {
          await callAdmin("admin_delete_post", { p_id: id });
          dropBackup(id);
        } else await callAdmin("admin_publish", { p_id: id, p_action: action });
      }
    });
  };

  const rowActions = (row: Row) => {
    const edit = (step?: number) =>
      void navigate({
        to: "/admin/posts/$id/edit",
        params: { id: row.id },
        search: step ? { step } : {},
      });
    return [
      { label: "Edit", onSelect: () => edit() },
      { label: "Preview", onSelect: () => edit(4) },
      {
        label: "Duplicate",
        disabled: busy,
        onSelect: () =>
          void run(async () => {
            const id = await callAdmin<string>("admin_duplicate_post", { p_id: row.id });
            await navigate({ to: "/admin/posts/$id/edit", params: { id } });
          }),
      },
      {
        label: "Unpublish",
        disabled: busy || (row.status !== "published" && row.status !== "scheduled"),
        onSelect: () =>
          void run(() => callAdmin("admin_publish", { p_id: row.id, p_action: "unpublish" })),
      },
      {
        label: "Delete",
        disabled: busy,
        danger: true,
        onSelect: () => {
          if (confirm(`Delete "${row.title}" for good?`)) {
            void run(async () => {
              await callAdmin("admin_delete_post", { p_id: row.id });
              dropBackup(row.id);
            });
          }
        },
      },
    ];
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
            className="ga-btn ga-small"
            disabled={busy}
            onClick={() => bulk("restore")}
          >
            Restore to draft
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
            <div className="ga-card ga-wide">
              <table className="ga-table">
                <thead>
                  <tr>
                    <th>Thumbnail</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Lang</th>
                    <th>Author</th>
                    <th>Status</th>
                    <th>Views</th>
                    <th>Likes</th>
                    <th>Published</th>
                    <th>Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row.id}>
                      <td data-label="Thumbnail">
                        <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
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
                          {row.thumbnail ? (
                            <img className="ga-thumb" src={assetThumb(row.thumbnail)} alt="" />
                          ) : (
                            <span className="ga-thumb" />
                          )}
                        </span>
                      </td>
                      <td data-label="Title">
                        <span className="ga-title-wrap">
                          <Link
                            to="/admin/posts/$id/edit"
                            params={{ id: row.id }}
                            className="ga-title"
                            title={row.title || "Untitled"}
                          >
                            <strong>{row.title || "Untitled"}</strong>
                          </Link>
                          {row.hasChanges && <span className="ga-muted">Unpublished changes</span>}
                        </span>
                      </td>
                      <td data-label="Category">{row.category ?? "—"}</td>
                      <td data-label="Language">{row.language.toUpperCase()}</td>
                      <td data-label="Author">{row.author}</td>
                      <td data-label="Status">
                        <Status status={row.status} />
                      </td>
                      <td data-label="Views">{row.views}</td>
                      <td data-label="Likes">{row.likes}</td>
                      <td data-label="Published">{formatDate(row.publishedAt)}</td>
                      <td data-label="Updated">{formatDate(row.updatedAt)}</td>
                      <td data-label="Actions">
                        <span className="ga-actions ga-row-actions">
                          {row.visible && (
                            <Link
                              to="/admin/campaigns/new"
                              search={{ article: row.groupId }}
                              className="ga-btn ga-small"
                            >
                              Send Newsletter
                            </Link>
                          )}
                          <Menu
                            label={`Actions for ${row.title || "Untitled"}`}
                            items={rowActions(row)}
                          />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager
                page={filters.page}
                size={20}
                total={total}
                onPage={(page) => setFilters({ ...filters, page })}
              />
            </div>
          ) : (
            <p className="ga-card ga-muted">No articles match.</p>
          )
        }
      </Load>
    </>
  );
}
