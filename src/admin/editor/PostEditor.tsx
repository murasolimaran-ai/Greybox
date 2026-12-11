import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import { Dialog, ErrorBox, Field, PageHead, Status } from "@/admin/components/ui";
import { CropDialog } from "@/admin/media/CropDialog";
import { AssetDetails, assetThumb, MediaPicker } from "@/admin/media/MediaPicker";
import { is16x9 } from "@/blog/utils/ratio";
import type { Taxonomy } from "@/admin/screens/TaxonomyScreens";
import { autosavePost, type PostInput } from "@/admin/server/admin.functions";
import { syncAlts } from "@/admin/server/media.functions";
import { LANGUAGE_NAMES, type Asset, type Language } from "@/blog/types";
import { formatDateTime } from "@/blog/utils/date";
import { mediaUrl } from "@/blog/utils/media";
import { slugify, SLUG_PATTERN } from "@/blog/utils/slug";
import { MAX_TAGS } from "@/blog/utils/tags";
import { SITE_URL } from "@/lib/seo";
import { CodeEditor } from "./CodeEditor";
import { ArticleImages } from "./ArticleImages";
import { Preview } from "./Preview";
import { TagInput } from "./TagInput";
import { UploadStep } from "./UploadStep";
import { dropBackup, readBackup, unsentDrafts, useAutosave, type Backup } from "./useAutosave";
import { isComplexHtml, VisualEditor } from "./VisualEditor";

const STEPS = ["Details", "Language", "Upload", "Editor", "Media", "SEO", "Review & publish"];
const TYPES = ["article", "tutorial", "research", "review", "project", "news"] as const;

export type PostRecord = PostInput & {
  id: string;
  groupId: string;
  status: string;
  version: number;
  publishedSlug: string | null;
  publishAt: string | null;
  publishedAt: string | null;
  hasChanges: boolean;
  featured: Asset | null;
  thumbnail: Asset | null;
  og: Asset | null;
  translations: { id: string; language: Language; slug: string; status: string }[];
  revisions: {
    id: string;
    version: number;
    title: string;
    updatedAt: string;
    live: boolean;
    draft: boolean;
  }[];
};

type Form = PostInput & { featured: Asset | null; thumbnail: Asset | null; og: Asset | null };
type Role = "featured" | "thumbnail" | "og";
type Groups = {
  groupId: string;
  versions: Partial<Record<Language, { id: string; title: string }>>;
}[];

const emptyForm = (id: string, language: Language, groupId: string | null): Form => ({
  id,
  groupId,
  language,
  slug: "",
  title: "",
  summary: "",
  contentType: "article",
  categoryId: null,
  tagIds: [],
  sourceHtml: "",
  sourceCss: "",
  featuredAssetId: null,
  thumbnailAssetId: null,
  ogAssetId: null,
  focusKeyword: "",
  secondaryKeywords: "",
  seoTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  noindex: false,
  featured: null,
  thumbnail: null,
  og: null,
});

const toForm = (post: PostRecord): Form => ({
  ...emptyForm(post.id, post.language, null),
  ...Object.fromEntries(
    Object.keys(emptyForm(post.id, "en", null)).map((key) => [key, post[key as keyof PostRecord]]),
  ),
  // The chosen translation link; an original article has none.
  ...{ groupId: post.translations.length ? post.groupId : null },
});

/** An untouched form creates no draft. Copied category and tags of a translation do not count. */
const worthSaving = (f: Form) =>
  [
    f.title,
    f.slug,
    f.summary,
    f.sourceHtml,
    f.sourceCss,
    f.focusKeyword,
    f.secondaryKeywords,
    f.seoTitle,
    f.metaDescription,
    f.canonicalUrl,
  ].some((v) => v.trim()) ||
  Boolean(f.featuredAssetId || f.thumbnailAssetId || f.ogAssetId || f.noindex) ||
  (!f.groupId && Boolean(f.categoryId || f.tagIds.length));

const CANONICAL = /^https:\/\/\S+\.\S+$/;

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/** What to open: the database copy, or newer text kept in this browser. */
function startFrom(
  id: string,
  post: PostRecord | null | undefined,
  language: Language,
  groupId: string | null,
) {
  const server = post ? toForm(post) : emptyForm(id, language, groupId);
  let copy = readBackup<Form>(id);
  // The database no longer has this draft, so it was deleted.
  if (copy && post === null && copy.version > 0) {
    dropBackup(id);
    copy = null;
  }
  const usable = copy && (post === undefined || copy.version === (post?.version ?? 0));
  return {
    form: usable ? copy!.form : server,
    version: post?.version ?? (usable ? copy!.version : 0),
    unsent: Boolean(usable),
    offer: copy && !usable ? copy : null,
  };
}

/** Offered on an empty Create Blog page, so unfinished work is easy to find. */
function ResumeDrafts({ current }: { current: string }) {
  const [hidden, setHidden] = useState(false);
  const query = useAdmin<{ items: { id: string; title: string; updatedAt: string }[] }>(
    "admin_list_posts",
    { p: { status: "draft", page: 1 } },
  );
  const [local] = useState(unsentDrafts);
  const saved = query.data?.items.slice(0, 3) ?? [];
  const unsent = local.filter((d) => d.id !== current);
  if (hidden || (!saved.length && !unsent.length)) return null;
  return (
    <section className="ga-card ga-resume" aria-label="Resume a draft">
      <h2>Resume a draft</h2>
      <ul className="ga-list">
        {unsent.map((d) => (
          <li key={d.id}>
            <span>{d.title || "Untitled"} · only in this browser</span>
            <Link to="/admin/posts/create" search={{ draft: d.id }} className="ga-btn ga-small">
              Resume draft
            </Link>
          </li>
        ))}
        {saved.map((d) => (
          <li key={d.id}>
            <span>
              {d.title || "Untitled"} · saved {formatDateTime(d.updatedAt)}
            </span>
            <Link to="/admin/posts/$id/edit" params={{ id: d.id }} className="ga-btn ga-small">
              Resume draft
            </Link>
          </li>
        ))}
      </ul>
      <div className="ga-actions">
        <button type="button" className="ga-btn ga-small" onClick={() => setHidden(true)}>
          Start new
        </button>
        <Link to="/admin/posts">All drafts</Link>
      </div>
    </section>
  );
}

export function PostEditor({
  id,
  post,
  creating = false,
  step,
  onStep,
  language = "en",
  groupId = null,
}: {
  id: string;
  /** null: not in the database yet. undefined: the database could not be reached. */
  post: PostRecord | null | undefined;
  creating?: boolean;
  step: number;
  onStep: (step: number) => void;
  language?: Language;
  groupId?: string | null;
}) {
  const [boot] = useState(() => startFrom(id, post, language, groupId));
  const [offer, setOffer] = useState<Backup<Form> | null>(boot.offer);
  const [ownGroup, setOwnGroup] = useState(post?.groupId ?? null);
  const [slugEdited, setSlugEdited] = useState(
    () =>
      Boolean(post?.publishedSlug) ||
      (Boolean(boot.form.slug) && boot.form.slug !== slugify(boot.form.title)),
  );
  const [slugFree, setSlugFree] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [mode, setMode] = useState<"code" | "visual" | "preview">("code");
  const [picking, setPicking] = useState<Role | "inline" | null>(null);
  const [align, setAlign] = useState("");
  const [cropping, setCropping] = useState<"featured" | "thumbnail" | null>(null);
  const [confirming, setConfirming] = useState<"publish" | "schedule" | null>(null);
  const [when, setWhen] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const client = useQueryClient();
  const navigate = useNavigate();
  const taxonomy = useAdmin<Taxonomy>("admin_taxonomy");
  const groups = useAdmin<Groups>("admin_languages");

  const {
    form,
    change: set,
    flush,
    flushQuietly,
    hold,
    status,
  } = useAutosave<Form>({
    id,
    start: boot.form,
    version: boot.version,
    savedAt: null,
    unsent: boot.unsent,
    worthSaving,
    save: (f, meta) => {
      const { featured: _f, thumbnail: _t, og: _o, ...input } = f;
      return autosavePost({ data: { ...input, id, ...meta } });
    },
    onSaved: (saved, first) => {
      setOwnGroup(saved.groupId);
      // Lists refresh when next opened; this page only when its labels change.
      void client.invalidateQueries({ queryKey: ["admin"], refetchType: "none" });
      if (first || (post?.publishedSlug && !post.hasChanges)) {
        void client.invalidateQueries({ queryKey: ["admin", "admin_get_post", { p_id: id }] });
      }
    },
  });

  /** A translation starts with the category and tags the article already has. */
  const adopt = async (group: string) => {
    const sibling = Object.values(groups.data?.find((g) => g.groupId === group)?.versions ?? {})
      .map((v) => v.id)
      .find((other) => other !== id);
    if (!sibling) return;
    const from = await callAdmin<PostRecord | null>("admin_get_post", { p_id: sibling });
    if (!from) return;
    set((f) => ({
      categoryId: f.categoryId ?? from.categoryId,
      tagIds: f.tagIds.length ? f.tagIds : from.tagIds,
      contentType: from.contentType,
    }));
  };
  const adopted = useRef(false);
  useEffect(() => {
    if (adopted.current || !groups.data || !groupId || post || boot.unsent) return;
    adopted.current = true;
    void hold(adopt(groupId)).catch(() => {});
  });

  // Slug uniqueness, checked while typing.
  useEffect(() => {
    if (!SLUG_PATTERN.test(form.slug)) return;
    const timer = setTimeout(() => {
      callAdmin<boolean>("admin_slug_available", {
        p_lang: form.language,
        p_slug: form.slug,
        p_exclude: id,
      })
        .then(setSlugFree)
        .catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [form.slug, form.language, id]);

  const refresh = () => client.invalidateQueries({ queryKey: ["admin"] });

  const work = async (task: () => Promise<string>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage({ ok: true, text: await task() });
      return true;
    } catch (e) {
      setMessage({ ok: false, text: errorText(e) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openSaved = () =>
    navigate({ to: "/admin/posts/$id/edit", params: { id }, search: { step }, replace: true });

  const saveDraft = () =>
    work(async () => {
      await flush();
      return worthSaving(form)
        ? "Draft saved. Visitors do not see it until you publish."
        : "Nothing to save yet. Start with a title.";
    });

  const act = (action: "publish" | "schedule" | "unpublish" | "archive" | "restore") =>
    work(async () => {
      // Everything typed is stored first, so exactly this draft is published.
      await flush();
      if (action === "publish" || action === "schedule") {
        await syncAlts({ data: { translationId: id, sourceHtml: form.sourceHtml } });
      }
      await callAdmin("admin_publish", {
        p_id: id,
        p_action: action,
        p_at: action === "schedule" ? new Date(when).toISOString() : null,
      });
      setConfirming(null);
      await refresh();
      if (creating) await openSaved();
      if (action === "schedule") {
        return `Scheduled for ${formatDateTime(new Date(when).toISOString())}.`;
      }
      return {
        publish: "Published.",
        unpublish: "Unpublished.",
        archive: "Archived.",
        restore: "Moved back to draft.",
      }[action];
    });

  // Language and translation link can change until the first publish.
  const locked = Boolean(post?.publishedSlug);

  const categories = taxonomy.data?.categories ?? [];
  const siblings = groups.data?.filter((g) => g.groupId !== (post?.groupId ?? ownGroup)) ?? [];
  const slugProblem = !form.slug
    ? "Enter a URL slug"
    : !SLUG_PATTERN.test(form.slug)
      ? "Use a-z, 0-9 and single dashes"
      : !slugFree
        ? "Already used by another article in this language"
        : "";

  const checks: [string, boolean, boolean][] = [
    // label, passed, required
    ["Title", Boolean(form.title.trim()), true],
    ["URL slug is valid and unique", !slugProblem, true],
    ["Category", Boolean(form.categoryId), true],
    [`Language: ${LANGUAGE_NAMES[form.language]}`, true, true],
    ["Content", Boolean(form.sourceHtml.trim()), true],
    [
      "Canonical URL starts with https://",
      !form.canonicalUrl || CANONICAL.test(form.canonicalUrl),
      true,
    ],
    ["Featured image", Boolean(form.featuredAssetId), false],
    [
      "Featured and thumbnail images are 16:9",
      [form.featured, form.thumbnail].every((a) => !a || is16x9(a.width, a.height)),
      true,
    ],
    ["Featured image alt text", !form.featured || Boolean(form.featured.alt), false],
    ["No missing files", !/<img[^>]+src="(?!https?:|\/)[^"]/i.test(form.sourceHtml), false],
    ["Short description", Boolean(form.summary.trim()), false],
    [
      "Meta description (up to 160)",
      form.metaDescription.length > 0 && form.metaDescription.length <= 160,
      false,
    ],
    ["SEO title up to 60", (form.seoTitle || form.title).length <= 60, false],
    [
      "Focus keyword in title or description",
      !form.focusKeyword ||
        `${form.seoTitle || form.title} ${form.metaDescription}`
          .toLowerCase()
          .includes(form.focusKeyword.toLowerCase()),
      false,
    ],
  ];
  const ready = checks.every(([, ok, required]) => ok || !required);

  const imageRole = (role: Role, label: string, hint: string) => (
    <div className="ga-card">
      <h2>{label}</h2>
      <p className="ga-muted" style={{ marginBottom: 10 }}>
        {hint}
      </p>
      {form[role] && (
        <>
          <img
            src={assetThumb(form[role])}
            alt={form[role].alt}
            style={{ maxHeight: 140, marginBottom: 10 }}
          />
        </>
      )}
      {role !== "og" && form[role] && !is16x9(form[role].width, form[role].height) && (
        <p className="ga-alert ga-warn">
          This image is not 16:9, so the article cannot be published with it.{" "}
          <button type="button" className="ga-btn ga-small" onClick={() => setCropping(role)}>
            Crop to 16:9
          </button>
        </p>
      )}
      <div className="ga-actions">
        <button type="button" className="ga-btn" onClick={() => setPicking(role)}>
          {form[role] ? "Change" : "Choose image"}
        </button>
        {form[role] && (
          <button
            type="button"
            className="ga-btn"
            onClick={() => set({ [role]: null, [`${role}AssetId`]: null })}
          >
            Remove
          </button>
        )}
      </div>
      {form[role] && (
        <details style={{ marginTop: 12 }}>
          <summary>Alt text, caption, credit, focal point</summary>
          <AssetDetails
            key={form[role].id}
            asset={form[role]}
            onSaved={(a) => set({ [role]: a })}
          />
        </details>
      )}
    </div>
  );

  const text = (
    key: "title" | "focusKeyword" | "secondaryKeywords" | "seoTitle" | "canonicalUrl",
    label: string,
    max: number,
    hint?: string,
  ) => (
    <Field label={label} hint={hint}>
      <input
        className="ga-input"
        maxLength={max}
        value={form[key]}
        onChange={(e) =>
          set({
            [key]: e.target.value,
            ...(key === "title" && !slugEdited ? { slug: slugify(e.target.value) } : {}),
          })
        }
      />
    </Field>
  );

  const slugField = (
    <Field label="URL slug" hint={slugProblem || `${SITE_URL}/blog/${form.language}/${form.slug}`}>
      <input
        className="ga-input"
        maxLength={120}
        value={form.slug}
        aria-invalid={Boolean(slugProblem)}
        onChange={(e) => {
          setSlugEdited(true);
          set({ slug: e.target.value.toLowerCase().replace(/\s+/g, "-") });
        }}
      />
      {post?.publishedSlug && post.publishedSlug !== form.slug && (
        <small>When you press Update, the old URL will redirect (301) to the new one.</small>
      )}
    </Field>
  );

  const insertImage = (asset: Asset) => {
    const attr = (v: string) =>
      v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const style =
      align === "left"
        ? ' style="float:left;max-width:50%;margin-right:1em"'
        : align === "right"
          ? ' style="float:right;max-width:50%;margin-left:1em"'
          : "";
    const img = `<img src="${mediaUrl(asset.path)}" alt="${attr(asset.alt)}"${
      asset.width ? ` width="${asset.width}" height="${asset.height}"` : ""
    }>`;
    const caption = [asset.caption, asset.credit].filter(Boolean).join(" · ");
    const block = caption
      ? `<figure${style}>${img}<figcaption>${attr(caption)}</figcaption></figure>`
      : img.replace("<img", `<img${style}`);
    set({ sourceHtml: `${form.sourceHtml}\n${block}` });
    setEditorKey((k) => k + 1);
  };

  return (
    // Leaving any field saves at once.
    <div onBlur={flushQuietly}>
      <PageHead title={creating ? "Create blog" : "Edit article"}>
        <span className="ga-save" data-state={status.state} role="status">
          {
            {
              idle: "",
              waiting: "Unsaved changes",
              saving: "Saving…",
              saved: status.at ? `Draft saved ${clock(status.at)}` : "Draft saved",
              error: "Save failed",
              conflict: "Changed elsewhere",
            }[status.state]
          }
        </span>
        {status.state === "error" && (
          <button type="button" className="ga-btn ga-small" onClick={flushQuietly}>
            Retry
          </button>
        )}
        {post && <Status status={post.status} />}
        {post?.hasChanges && <span className="ga-muted">Unpublished changes</span>}
        {post?.status === "published" && (
          <Link to="/admin/campaigns/new" search={{ article: post.groupId }} className="ga-btn">
            Send Newsletter
          </Link>
        )}
        <button type="button" className="ga-btn" disabled={busy} onClick={() => void saveDraft()}>
          {busy ? "Working…" : "Save draft"}
        </button>
      </PageHead>

      <nav className="ga-steps" aria-label="Steps">
        {STEPS.map((label, i) => (
          <button
            type="button"
            key={label}
            aria-current={step === i + 1 ? "step" : undefined}
            onClick={() => onStep(i + 1)}
          >
            {i + 1}. {label}
          </button>
        ))}
      </nav>

      {status.state === "error" && (
        <p className="ga-alert" role="alert">
          Save failed: {status.error} Your text is kept in this browser and will be sent again.
        </p>
      )}
      {status.state === "conflict" && (
        <p className="ga-alert" role="alert">
          {status.error}. Your text here is kept in this browser.{" "}
          <button
            type="button"
            className="ga-btn ga-small"
            onClick={() => window.location.reload()}
          >
            Load the latest
          </button>
        </p>
      )}
      {offer && (
        <div className="ga-info ga-warn ga-actions">
          <span>
            This browser has changes from {formatDateTime(offer.at)} that never reached the server.
          </span>
          <button
            type="button"
            className="ga-btn ga-small"
            onClick={() => {
              set(offer.form);
              setOffer(null);
              setEditorKey((k) => k + 1);
            }}
          >
            Use them
          </button>
          <button
            type="button"
            className="ga-btn ga-small"
            onClick={() => {
              dropBackup(id);
              setOffer(null);
            }}
          >
            Discard
          </button>
        </div>
      )}
      {creating && !post && !groupId && !boot.unsent && status.state === "idle" && (
        <ResumeDrafts current={id} />
      )}

      {message && (
        <p className={message.ok ? "ga-info" : "ga-alert"} role="status">
          {message.text}
        </p>
      )}

      {step === 1 && (
        <div className="ga-card">
          {text("title", "Article title", 200)}
          {slugField}
          <div className="ga-two">
            <Field label="Content type">
              <select
                className="ga-input"
                value={form.contentType}
                onChange={(e) => set({ contentType: e.target.value as Form["contentType"] })}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Category" hint={<Link to="/admin/categories">Manage categories</Link>}>
              <select
                className="ga-input"
                value={form.categoryId ?? ""}
                onChange={(e) => set({ categoryId: e.target.value || null })}
              >
                <option value="">Choose…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.active ? "" : " (inactive)"}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <TagInput
            value={form.tagIds}
            tags={taxonomy.data?.tags ?? []}
            hold={hold}
            onAdd={(ids) =>
              set((f) => ({ tagIds: [...new Set([...f.tagIds, ...ids])].slice(0, MAX_TAGS) }))
            }
            onRemove={(tagId) => set((f) => ({ tagIds: f.tagIds.filter((x) => x !== tagId) }))}
          />
          <p className="ga-muted" style={{ marginBottom: 14 }}>
            <Link to="/admin/tags">Manage tags</Link>
          </p>
          <Field
            label="Short description"
            hint={`${form.summary.length}/500 · shown on article cards`}
          >
            <textarea
              className="ga-input"
              maxLength={500}
              value={form.summary}
              onChange={(e) => set({ summary: e.target.value })}
            />
          </Field>
          {imageRole("featured", "Featured image", "Large image at the top of the article")}
        </div>
      )}

      {step === 2 && (
        <div className="ga-card">
          <Field
            label="Language"
            hint={
              locked
                ? "A published article keeps its language. Create a translation for the other one."
                : undefined
            }
          >
            <select
              className="ga-input"
              disabled={locked || Boolean(groupId)}
              value={form.language}
              onChange={(e) => set({ language: e.target.value as Language })}
            >
              <option value="en">English</option>
              <option value="tl">Tanglish</option>
            </select>
          </Field>

          {!locked && (
            <Field label="Original or translation">
              <select
                className="ga-input"
                value={form.groupId ?? ""}
                onChange={(e) => {
                  const group = e.target.value || null;
                  set({ groupId: group, detach: !group });
                  if (group) void hold(adopt(group)).catch(() => {});
                }}
              >
                <option value="">Create an original article</option>
                {groups.data
                  ?.filter(
                    (g) =>
                      g.groupId === form.groupId ||
                      (g.groupId !== ownGroup && !g.versions[form.language]),
                  )
                  .map((g) => (
                    <option key={g.groupId} value={g.groupId}>
                      Translation of:{" "}
                      {Object.values(g.versions).find((v) => v.id !== id)?.title || "Untitled"}
                    </option>
                  ))}
              </select>
            </Field>
          )}

          {post && (
            <>
              <h2>Linked translations</h2>
              <ul className="ga-list" style={{ marginBottom: 14 }}>
                {!post.translations.length && <li className="ga-muted">None yet.</li>}
                {post.translations.map((t) => (
                  <li key={t.id}>
                    <Link to="/admin/posts/$id/edit" params={{ id: t.id }}>
                      {LANGUAGE_NAMES[t.language]}: /blog/{t.language}/{t.slug}
                    </Link>
                    <Status status={t.status} />
                  </li>
                ))}
              </ul>
              {!post.translations.length && (
                <>
                  <Link
                    to="/admin/posts/create"
                    search={{ group: post.groupId, lang: post.language === "en" ? "tl" : "en" }}
                    className="ga-btn"
                  >
                    Create translation
                  </Link>
                  <Field label="Or link an existing article as its translation">
                    <select
                      className="ga-input"
                      value=""
                      onChange={(e) => {
                        const target = e.target.value;
                        if (!target || !confirm("Link these two articles as translations?")) return;
                        void work(async () => {
                          await flush();
                          await callAdmin("admin_link_translation", {
                            p_id: post.id,
                            p_target: target,
                          });
                          window.location.reload();
                          return "Linked.";
                        });
                      }}
                    >
                      <option value="">Choose…</option>
                      {siblings
                        .filter((g) => !g.versions[post.language])
                        .map((g) => {
                          const v = Object.values(g.versions)[0]!;
                          return (
                            <option key={g.groupId} value={v.id}>
                              {v.title || "Untitled"}
                            </option>
                          );
                        })}
                    </select>
                  </Field>
                </>
              )}
            </>
          )}
        </div>
      )}

      {step === 3 && (
        <UploadStep
          postId={ownGroup}
          hold={hold}
          html={form.sourceHtml}
          css={form.sourceCss}
          onChange={(patch) => set(patch)}
        />
      )}

      {step === 4 && (
        <div className="ga-card">
          <div className="ga-tabs" role="group" aria-label="Editor mode">
            {(["code", "visual", "preview"] as const).map((m) => (
              <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
                {{ code: "Code editor", visual: "Visual editor", preview: "Live preview" }[m]}
              </button>
            ))}
          </div>
          {mode !== "preview" && (
            <div className="ga-actions" style={{ marginBottom: 10 }}>
              <button
                type="button"
                className="ga-btn ga-small"
                onClick={() => setPicking("inline")}
              >
                Insert image from library
              </button>
              <select
                className="ga-input"
                style={{ width: "auto" }}
                aria-label="Image alignment"
                value={align}
                onChange={(e) => setAlign(e.target.value)}
              >
                <option value="">Centre</option>
                <option value="left">Float left</option>
                <option value="right">Float right</option>
              </select>
            </div>
          )}
          {mode === "code" && (
            <CodeEditor value={form.sourceHtml} onChange={(sourceHtml) => set({ sourceHtml })} />
          )}
          {mode === "visual" && (
            <>
              {isComplexHtml(form.sourceHtml) && (
                <p className="ga-info ga-warn">
                  This HTML has custom layout or classes. Editing it here will simplify it. Use the
                  code editor to keep it exactly.
                </p>
              )}
              <VisualEditor
                key={editorKey}
                value={form.sourceHtml}
                onChange={(sourceHtml) => set({ sourceHtml })}
                onImage={() => setPicking("inline")}
              />
            </>
          )}
          {mode === "preview" && (
            <Preview title={form.title} sourceHtml={form.sourceHtml} sourceCss={form.sourceCss} />
          )}
          {mode !== "preview" && (
            <ArticleImages
              html={form.sourceHtml}
              onChange={(sourceHtml) => {
                set({ sourceHtml });
                setEditorKey((k) => k + 1);
              }}
            />
          )}
        </div>
      )}

      {step === 5 && (
        <>
          {imageRole("featured", "Featured image", "Top of the article")}
          {imageRole("thumbnail", "Thumbnail", "Article cards. Uses the featured image when empty")}
          {imageRole(
            "og",
            "Social sharing image",
            "Shown when the link is shared. Uses the featured image when empty",
          )}
          <p className="ga-muted">
            Add images inside the article from the Editor step. Your author photo is on the{" "}
            <Link to="/admin/profile">Profile</Link> page.
          </p>
        </>
      )}

      {step === 6 && (
        <div className="ga-card">
          <div className="ga-two">
            {text("focusKeyword", "Focus keyword", 100)}
            {text("secondaryKeywords", "Secondary keywords", 300, "Comma separated")}
          </div>
          {text(
            "seoTitle",
            "SEO title",
            120,
            `${(form.seoTitle || form.title).length}/60 · uses the article title when empty`,
          )}
          <Field label="Meta description" hint={`${form.metaDescription.length}/160`}>
            <textarea
              className="ga-input"
              maxLength={320}
              value={form.metaDescription}
              onChange={(e) => set({ metaDescription: e.target.value })}
            />
          </Field>
          {slugField}
          {text(
            "canonicalUrl",
            "Canonical URL",
            300,
            "Leave empty unless the original lives somewhere else (https://…)",
          )}
          <label className="ga-check">
            <input
              type="checkbox"
              checked={form.noindex}
              onChange={(e) => set({ noindex: e.target.checked })}
            />
            Ask search engines not to index this article
          </label>
          <p className="ga-muted">
            Added automatically: article schema, author, publication and updated dates, language,
            and social tags. Social image is chosen in the Media step. Ranking and indexing are
            decided by search engines.
          </p>
        </div>
      )}

      {step === 7 && (
        <>
          <div className="ga-card">
            <h2>Checks</h2>
            <ul className="ga-list">
              {checks.map(([label, ok, required]) => (
                <li key={label}>
                  <span>{label}</span>
                  <span className="ga-badge" data-status={ok ? "published" : ""}>
                    {ok ? "OK" : required ? "Required" : "Warning"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="ga-card">
            <h2>Mobile preview</h2>
            <Preview
              title={form.title}
              sourceHtml={form.sourceHtml}
              sourceCss={form.sourceCss}
              initialSize="Mobile"
            />
          </div>
          <div className="ga-card">
            <h2>Publish</h2>
            <div className="ga-actions">
              <button
                type="button"
                className="ga-btn"
                disabled={busy}
                onClick={() => void saveDraft()}
              >
                Save draft
              </button>
              <button
                type="button"
                className="ga-btn ga-primary"
                disabled={busy || !ready}
                onClick={() => setConfirming("publish")}
              >
                {post?.status === "published" ? "Update…" : "Publish now…"}
              </button>
              {post?.status !== "published" && (
                <>
                  <input
                    className="ga-input"
                    style={{ width: "auto" }}
                    type="datetime-local"
                    aria-label="Publish date and time"
                    value={when}
                    onChange={(e) => setWhen(e.target.value)}
                  />
                  <button
                    type="button"
                    className="ga-btn"
                    disabled={busy || !ready || !when}
                    onClick={() => setConfirming("schedule")}
                  >
                    Schedule…
                  </button>
                </>
              )}
              {(post?.status === "published" || post?.status === "scheduled") && (
                <button
                  type="button"
                  className="ga-btn"
                  disabled={busy}
                  onClick={() => void act("unpublish")}
                >
                  Unpublish
                </button>
              )}
              {post && post.status !== "archived" && (
                <button
                  type="button"
                  className="ga-btn"
                  disabled={busy}
                  onClick={() => void act("archive")}
                >
                  Archive
                </button>
              )}
              {post?.status === "archived" && (
                <button
                  type="button"
                  className="ga-btn"
                  disabled={busy}
                  onClick={() => void act("restore")}
                >
                  Restore to draft
                </button>
              )}
              {post?.status === "published" && (
                <a
                  className="ga-btn"
                  href={`/blog/${post.language}/${post.publishedSlug}`}
                  target="_blank"
                  rel="noopener"
                >
                  View live
                </a>
              )}
            </div>
          </div>
          {post && post.revisions.length > 1 && (
            <div className="ga-card">
              <h2>Version history</h2>
              <ul className="ga-list">
                {post.revisions.map((r) => (
                  <li key={r.id}>
                    <span>
                      v{r.version} · {r.title || "Untitled"} · {formatDateTime(r.updatedAt)}
                      {r.live && " · live"}
                      {r.draft && " · current draft"}
                    </span>
                    {!r.draft && (
                      <button
                        type="button"
                        className="ga-btn ga-small"
                        disabled={busy}
                        onClick={() => {
                          if (!confirm("Copy this version into your draft?")) return;
                          void work(async () => {
                            await flush();
                            await callAdmin("admin_restore_revision", {
                              p_id: post.id,
                              p_revision: r.id,
                            });
                            await refresh();
                            window.location.reload();
                            return "Restored.";
                          });
                        }}
                      >
                        Restore
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <div className="ga-actions">
        <button
          type="button"
          className="ga-btn"
          disabled={step === 1}
          onClick={() => onStep(step - 1)}
        >
          Back
        </button>
        <button
          type="button"
          className="ga-btn ga-primary"
          disabled={step === STEPS.length}
          onClick={() => onStep(step + 1)}
        >
          Next
        </button>
      </div>

      {confirming && (
        <Dialog
          title={confirming === "publish" ? "Confirm publish" : "Confirm schedule"}
          onClose={() => setConfirming(null)}
        >
          <p className="ga-info">
            {confirming === "publish"
              ? "This will be public now at "
              : `This will be public on ${formatDateTime(new Date(when).toISOString())} at `}
            <strong>
              /blog/{form.language}/{form.slug}
            </strong>
          </p>
          <ErrorBox error={message && !message.ok ? message.text : null} />
          <Preview title={form.title} sourceHtml={form.sourceHtml} sourceCss={form.sourceCss} />
          <div className="ga-actions" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="ga-btn ga-primary"
              disabled={busy}
              onClick={() => void act(confirming)}
            >
              {busy
                ? "Working…"
                : confirming === "publish"
                  ? "Confirm Publish"
                  : "Confirm Schedule"}
            </button>
            <button type="button" className="ga-btn" onClick={() => setConfirming(null)}>
              Keep editing
            </button>
          </div>
        </Dialog>
      )}

      {picking && (
        <MediaPicker
          title="Choose an image"
          postId={ownGroup}
          onClose={() => setPicking(null)}
          onPick={(asset) => {
            if (picking === "inline") insertImage(asset);
            else set({ [picking]: asset, [`${picking}AssetId`]: asset.id });
            if (
              (picking === "featured" || picking === "thumbnail") &&
              !is16x9(asset.width, asset.height)
            ) {
              setCropping(picking);
            }
            setPicking(null);
          }}
        />
      )}
      {cropping && form[cropping] && (
        <CropDialog
          asset={form[cropping]}
          postId={ownGroup}
          onClose={() => setCropping(null)}
          onDone={(asset) => {
            set({ [cropping]: asset, [`${cropping}AssetId`]: asset.id });
            setCropping(null);
          }}
        />
      )}
    </div>
  );
}

type OpenProps = { id: string; step: number; onStep: (s: number) => void };

// Always read afresh: an older cached copy would be saved back over newer text.
const useDraft = (id: string) =>
  useAdmin<PostRecord | null>("admin_get_post", { p_id: id }, { gcTime: 0 });

export function EditPost({ id, step, onStep }: OpenProps) {
  const query = useDraft(id);
  const offline = query.data === undefined && query.error && readBackup(id);
  // A failed refresh must not close an editor that is already open.
  if (query.data === undefined && !offline) {
    return query.error ? <ErrorBox error={query.error} /> : <p className="ga-muted">Loading…</p>;
  }
  if (query.data === null && !readBackup(id)) {
    return <p className="ga-card">This article no longer exists.</p>;
  }
  return <PostEditor key={id} id={id} post={query.data} step={step} onStep={onStep} />;
}

/** The create page. Its draft id is in the address, so a refresh opens the same draft. */
export function NewPost({
  id,
  step,
  onStep,
  language,
  groupId,
}: OpenProps & { language: Language; groupId: string | null }) {
  const query = useDraft(id);
  if (query.data === undefined && !query.error) return <p className="ga-muted">Loading…</p>;
  return (
    <PostEditor
      key={id}
      id={id}
      post={query.data}
      creating
      step={step}
      onStep={onStep}
      language={language}
      groupId={groupId}
    />
  );
}
