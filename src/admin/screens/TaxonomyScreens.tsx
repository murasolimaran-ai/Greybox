import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import {
  Dialog,
  ErrorBox,
  Field,
  focusField,
  Load,
  PageHead,
  RequiredNote,
} from "@/admin/components/ui";
import { MediaPicker } from "@/admin/media/MediaPicker";
import { CATEGORY_ICONS, CategoryIcon } from "@/blog/components/icons";
import { mediaUrl } from "@/blog/utils/media";
import { categoryIssues, countWords, LIMITS, missing } from "@/blog/utils/rules";
import { slugify } from "@/blog/utils/slug";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  shortCode: string;
  description: string;
  parentId: string | null;
  imagePath: string | null;
  seoTitle: string;
  seoDescription: string;
  displayOrder: number;
  active: boolean;
  count: number;
};
export type TagRow = { id: string; name: string; slug: string; count: number };
export type Taxonomy = { categories: CategoryRow[]; tags: TagRow[] };

const EMPTY: Omit<CategoryRow, "id" | "count"> & { id: string } = {
  id: "",
  name: "",
  slug: "",
  shortCode: "",
  description: "",
  parentId: null,
  imagePath: null,
  seoTitle: "",
  seoDescription: "",
  displayOrder: 0,
  active: true,
};

function useAction() {
  const client = useQueryClient();
  const [error, setError] = useState("");
  const run = async (work: () => Promise<unknown>) => {
    setError("");
    try {
      await work();
      await client.invalidateQueries({ queryKey: ["admin"] });
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    }
  };
  return { error, run };
}

export function CategoriesScreen() {
  const query = useAdmin<Taxonomy>("admin_taxonomy");
  const icons = useAdmin<Record<string, string>>("admin_category_icons");
  const [icon, setIcon] = useState("");
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const [removing, setRemoving] = useState<CategoryRow | null>(null);
  const [reassign, setReassign] = useState("");
  const [picking, setPicking] = useState(false);
  const { error, run } = useAction();
  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => (f ? { ...f, ...patch } : f));

  const [touched, setTouched] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const issues = form ? categoryIssues(form, query.data?.categories ?? []) : [];
  const errors = issues.filter((i) => i.level === "error");
  const messages = (field: string) => ({
    name: field,
    error: issues.find(
      (i) => i.field === field && i.level === "error" && (tried || touched.includes(field)),
    )?.text,
    warning: issues.find((i) => i.field === field && i.level === "warning")?.text,
  });
  const edit = (field: string, patch: Partial<typeof EMPTY>) => {
    setTouched((all) => [...all, field]);
    set(patch);
  };
  const open = (value: typeof EMPTY, chosen: string) => {
    setTouched([]);
    setTried(false);
    setIcon(chosen);
    setForm(value);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (errors.length) {
      setTried(true);
      focusField(errors.map((i) => i.field));
      return;
    }
    const saved = await run(async () => {
      const id = await callAdmin<string>("admin_save_category", { p: form });
      await callAdmin("admin_set_category_icon", { p_id: id, p_icon: icon });
    });
    if (saved) setForm(null);
  };

  const text = (
    key: "name" | "slug" | "shortCode" | "seoTitle",
    label: string,
    max: number,
    hint?: string,
  ) => (
    <Field label={label} hint={hint} required={key !== "shortCode"} {...messages(key)}>
      <input
        className="ga-input"
        maxLength={max}
        value={form![key]}
        onChange={(e) =>
          edit(
            key,
            key === "name" && !form!.id
              ? { name: e.target.value, slug: slugify(e.target.value) }
              : { [key]: e.target.value },
          )
        }
      />
    </Field>
  );
  const words = (value: string, min: number, max: number) =>
    `${countWords(value)} words (${min} to ${max})`;

  return (
    <>
      <PageHead title="Categories">
        <button type="button" className="ga-btn ga-primary" onClick={() => open(EMPTY, "folder")}>
          New category
        </button>
      </PageHead>
      <ErrorBox error={error} />
      <Load query={query}>
        {({ categories }) => (
          <div className="ga-card">
            <table className="ga-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Articles</th>
                  <th>State</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Order">{c.displayOrder}</td>
                    <td data-label="Name">
                      <div>
                        <strong className="ga-with-icon">
                          <CategoryIcon name={icons.data?.[c.id] ?? ""} size={16} /> {c.name}
                        </strong>
                        <div className="ga-muted">
                          /blog/category/{c.slug}
                          {c.parentId &&
                            ` · in ${categories.find((p) => p.id === c.parentId)?.name}`}
                        </div>
                      </div>
                    </td>
                    <td data-label="Code">{c.shortCode}</td>
                    <td data-label="Articles">{c.count}</td>
                    <td data-label="State">{c.active ? "Active" : "Inactive"}</td>
                    <td data-label="Actions">
                      <div className="ga-actions">
                        <button
                          type="button"
                          className="ga-btn ga-small"
                          onClick={() => open(c, icons.data?.[c.id] || "folder")}
                        >
                          Edit
                        </button>
                        <Link
                          to="/admin/pins"
                          search={{ category: c.id }}
                          className="ga-btn ga-small"
                        >
                          Pins
                        </Link>
                        <button
                          type="button"
                          className="ga-btn ga-small ga-danger"
                          onClick={() => {
                            setReassign("");
                            setRemoving(c);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Load>

      {form && (
        <Dialog title={form.id ? "Edit category" : "New category"} onClose={() => setForm(null)}>
          <form onSubmit={save} noValidate>
            <ErrorBox error={error} />
            <RequiredNote />
            <div className="ga-two">
              {text(
                "name",
                "Name",
                80,
                `${LIMITS.CATEGORY_NAME_MIN} to ${LIMITS.CATEGORY_NAME_MAX} characters`,
              )}
              {text("slug", "Slug", 100, `/blog/category/${form.slug}`)}
              {text("shortCode", "Short code", 10)}
              <Field label="Parent category">
                <select
                  className="ga-input"
                  value={form.parentId ?? ""}
                  onChange={(e) => set({ parentId: e.target.value || null })}
                >
                  <option value="">None</option>
                  {query.data?.categories
                    .filter((c) => c.id !== form.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </Field>
            </div>
            <p className="ga-label">Icon</p>
            <div className="ga-icons" role="group" aria-label="Icon">
              {Object.keys(CATEGORY_ICONS).map((name) => (
                <button
                  key={name}
                  type="button"
                  className="ga-icon-btn"
                  aria-label={name}
                  aria-pressed={icon === name}
                  onClick={() => setIcon(name)}
                >
                  <CategoryIcon name={name} />
                </button>
              ))}
            </div>
            <Field
              label="Description"
              required
              hint={words(
                form.description,
                LIMITS.CATEGORY_DESCRIPTION_MIN_WORDS,
                LIMITS.CATEGORY_DESCRIPTION_MAX_WORDS,
              )}
              {...messages("description")}
            >
              <textarea
                className="ga-input"
                maxLength={400}
                value={form.description}
                onChange={(e) => edit("description", { description: e.target.value })}
              />
            </Field>
            <div className="ga-two">
              {text("seoTitle", "SEO title", 70, `${form.seoTitle.length} characters`)}
              <Field label="Display order">
                <input
                  className="ga-input"
                  type="number"
                  value={form.displayOrder}
                  onChange={(e) => set({ displayOrder: Math.trunc(Number(e.target.value)) })}
                />
              </Field>
            </div>
            <Field
              label="SEO description"
              required
              hint={words(
                form.seoDescription,
                LIMITS.CATEGORY_META_MIN_WORDS,
                LIMITS.CATEGORY_META_MAX_WORDS,
              )}
              {...messages("seoDescription")}
            >
              <textarea
                className="ga-input"
                maxLength={320}
                value={form.seoDescription}
                onChange={(e) => edit("seoDescription", { seoDescription: e.target.value })}
              />
            </Field>
            <Field label="Status" name="status" required>
              <select
                className="ga-input"
                value={form.active ? "active" : "inactive"}
                onChange={(e) => set({ active: e.target.value === "active" })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <div className="ga-actions" style={{ marginBottom: 12 }}>
              {form.imagePath && (
                <img src={mediaUrl(form.imagePath)} alt="" width="48" height="48" />
              )}
              <button type="button" className="ga-btn" onClick={() => setPicking(true)}>
                {form.imagePath ? "Change image" : "Choose image"}
              </button>
            </div>
            <p className="ga-muted" style={{ marginBottom: 12 }}>
              Changing a category never changes article URLs.
            </p>
            {tried && errors.length > 0 && (
              <p className="ga-alert" role="alert">
                {missing(errors.length, "saving")}
              </p>
            )}
            <button className="ga-btn ga-primary">Save category</button>
          </form>
          {picking && (
            <MediaPicker
              title="Category image"
              onClose={() => setPicking(false)}
              onPick={(asset) => {
                set({ imagePath: asset.variants[0]?.path ?? asset.path });
                setPicking(false);
              }}
            />
          )}
        </Dialog>
      )}

      {removing && (
        <Dialog title={`Delete ${removing.name}`} onClose={() => setRemoving(null)}>
          <p style={{ marginBottom: 12 }}>
            Articles are not deleted. Choose where the {removing.count} article(s) go.
          </p>
          <Field label="Move articles to">
            <select
              className="ga-input"
              value={reassign}
              onChange={(e) => setReassign(e.target.value)}
            >
              <option value="">Leave them uncategorised</option>
              {query.data?.categories
                .filter((c) => c.id !== removing.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          <button
            type="button"
            className="ga-btn ga-danger"
            onClick={async () => {
              await run(() =>
                callAdmin("admin_delete_category", {
                  p_id: removing.id,
                  p_reassign: reassign || null,
                }),
              );
              setRemoving(null);
            }}
          >
            Delete category
          </button>
        </Dialog>
      )}
    </>
  );
}

export function TagsScreen() {
  const query = useAdmin<Taxonomy>("admin_taxonomy");
  const [editing, setEditing] = useState<{ id: string; name: string; slug: string }>({
    id: "",
    name: "",
    slug: "",
  });
  const { error, run } = useAction();

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const tag = { ...editing, slug: editing.slug || slugify(editing.name) };
    if (await run(() => callAdmin("admin_save_tag", { p: tag }))) {
      setEditing({ id: "", name: "", slug: "" });
    }
  };

  return (
    <>
      <PageHead title="Tags" />
      <ErrorBox error={error} />
      <form onSubmit={save} className="ga-card ga-actions">
        <input
          className="ga-input"
          style={{ maxWidth: 240 }}
          required
          maxLength={60}
          placeholder="Tag name"
          aria-label="Tag name"
          value={editing.name}
          onChange={(e) =>
            setEditing({
              ...editing,
              name: e.target.value,
              slug: editing.id ? editing.slug : slugify(e.target.value),
            })
          }
        />
        <input
          className="ga-input"
          style={{ maxWidth: 240 }}
          placeholder="slug"
          aria-label="Tag slug"
          value={editing.slug}
          onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
        />
        <button className="ga-btn ga-primary">{editing.id ? "Save tag" : "Add tag"}</button>
        {editing.id && (
          <button
            type="button"
            className="ga-btn"
            onClick={() => setEditing({ id: "", name: "", slug: "" })}
          >
            Cancel
          </button>
        )}
      </form>
      <Load query={query}>
        {({ tags }) => (
          <ul className="ga-card ga-list">
            {!tags.length && <li className="ga-muted">No tags yet.</li>}
            {tags.map((tag) => (
              <li key={tag.id}>
                <span>
                  <strong>{tag.name}</strong>{" "}
                  <span className="ga-muted">{tag.count} article(s)</span>
                </span>
                <span className="ga-actions">
                  <button type="button" className="ga-btn ga-small" onClick={() => setEditing(tag)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="ga-btn ga-small ga-danger"
                    onClick={() => {
                      if (confirm(`Delete the tag "${tag.name}"?`)) {
                        void run(() => callAdmin("admin_delete_tag", { p_id: tag.id }));
                      }
                    }}
                  >
                    Delete
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Load>
    </>
  );
}
