import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { callAdmin, errorText, useAdmin } from "@/admin/components/api";
import {
  Dialog,
  ErrorBox,
  Field,
  focusField,
  PageHead,
  RequiredNote,
  Status,
} from "@/admin/components/ui";
import { CropDialog } from "@/admin/media/CropDialog";
import { AssetDetails, assetThumb, MediaPicker } from "@/admin/media/MediaPicker";
import { is16x9 } from "@/blog/utils/ratio";
import type { Taxonomy } from "@/admin/screens/TaxonomyScreens";
import { autosavePost, type PostInput } from "@/admin/server/admin.functions";
import { syncAlts } from "@/admin/server/media.functions";
import { LANGUAGES, LANGUAGE_NAMES, type Asset, type Language } from "@/blog/types";
import { formatDateTime } from "@/blog/utils/date";
import { mediaUrl } from "@/blog/utils/media";
import {
  articleIssues,
  countWords,
  keywordList,
  length,
  LIMITS,
  missing,
  readContent,
  type Issue,
} from "@/blog/utils/rules";
import { slugify, SLUG_PATTERN } from "@/blog/utils/slug";
import { MAX_TAGS } from "@/blog/utils/tags";
import { SITE_URL } from "@/lib/seo";
import { CodeEditor } from "./CodeEditor";
import { ArticleImages } from "./ArticleImages";
import { Preview } from "./Preview";
import { TagInput } from "./TagInput";
import { SeoSuggestions } from "./SeoSuggestions";
import {
  copiedBody,
  copiedFields,
  emptyForm,
  followsTitle,
  freeSlug,
  inheritFields,
  liveMeta,
  loadTranslation,
  otherLanguage,
  sameMeta,
  type Form,
  type Groups,
  type Meta,
  type Source,
  type TranslationStart,
} from "./translation";
import { TranslationNotice } from "./TranslationNotice";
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
  /** This version joined an article that was started in the other language. */
  isTranslation?: boolean;
  groupMeta?: Meta;
  revisions: {
    id: string;
    version: number;
    title: string;
    updatedAt: string;
    live: boolean;
    draft: boolean;
  }[];
};

type Role = "featured" | "thumbnail" | "og";

const toForm = (post: PostRecord): Form => ({
  ...emptyForm(post.id, post.language, null),
  ...Object.fromEntries(
    Object.keys(emptyForm(post.id, "en", null)).map((key) => [key, post[key as keyof PostRecord]]),
  ),
  // The chosen translation link; an original article has none.
  ...{ groupId: post.translations.length ? post.groupId : null },
});

/** An untouched form creates no draft. Category and tags of a translation alone do not count. */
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

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/** What to open: the database copy, or newer text kept in this browser. */
function startFrom(
  id: string,
  post: PostRecord | null | undefined,
  language: Language,
  groupId: string | null,
  fresh: Form | undefined,
) {
  const server = post ? toForm(post) : (fresh ?? emptyForm(id, language, groupId));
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
  start,
  onLanguage,
}: {
  id: string;
  /** null: not in the database yet. undefined: the database could not be reached. */
  post: PostRecord | null | undefined;
  creating?: boolean;
  step: number;
  onStep: (step: number) => void;
  language?: Language;
  groupId?: string | null;
  /** A new translation, already filled from the original. */
  start?: Form | undefined;
  onLanguage?: ((language: Language) => void) | undefined;
}) {
  const [boot] = useState(() => startFrom(id, post, language, groupId, start));
  const [offer, setOffer] = useState<Backup<Form> | null>(boot.offer);
  const [ownGroup, setOwnGroup] = useState(post?.groupId ?? null);
  const [slugEdited, setSlugEdited] = useState(
    () =>
      Boolean(post?.publishedSlug) ||
      !followsTitle(boot.form.slug, boot.form.title, Boolean(boot.form.groupId)),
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
  const profile = useAdmin<{ name: string } | null>("admin_me");
  // Where messages are shown: fields typed in, steps tried with Next, or everything.
  const [touched, setTouched] = useState<string[]>([]);
  const [tried, setTried] = useState<number[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [blocked, setBlocked] = useState<number | null>(null);
  const [focus, setFocus] = useState<{ step: number; fields: string[] } | null>(null);
  const [takenText, setTakenText] = useState("");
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

  /** "Translation of" chosen by hand. Nothing changes unless the other article can be read. */
  const join = async (group: string) => {
    const other = Object.values(groups.data?.find((g) => g.groupId === group)?.versions ?? {}).find(
      (v) => v.id !== id,
    );
    const from = other && (await callAdmin<Source | null>("admin_get_post", { p_id: other.id }));
    if (!from) throw new Error("That article no longer exists.");
    const slug = await freeSlug(slugify(form.title || from.title), (candidate) =>
      callAdmin<boolean>("admin_slug_available", {
        p_lang: form.language,
        p_slug: candidate,
        p_exclude: id,
      }),
    );
    set((f) => ({
      ...inheritFields(f, from),
      ...(f.slug ? {} : { slug }),
      groupId: group,
      detach: false,
    }));
  };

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

  // The same meta description on another article, checked while typing.
  const description = form.metaDescription.trim() || form.summary.trim();
  useEffect(() => {
    if (countWords(description) < LIMITS.META_MIN_WORDS) return;
    const timer = setTimeout(() => {
      callAdmin<boolean>("admin_description_taken", { p_text: description, p_id: id })
        .then((taken) => setTakenText(taken ? description : ""))
        .catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [description, id]);

  const content = useMemo(
    () => readContent(form.sourceHtml, form.title),
    [form.sourceHtml, form.title],
  );

  // Waits until the wanted step is on screen.
  useEffect(() => {
    if (focus?.step !== step) return;
    focusField(focus.fields);
    setFocus(null);
  }, [focus, step]);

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
      // A translation that was only filled in still has to be sent.
      if (!post && worthSaving(form)) set({});
      await flush();
      if (!worthSaving(form)) return "Nothing to save yet. Start with a title.";
      setShowAll(true);
      const left = errors.length
        ? ` ${errors.length} required item${errors.length === 1 ? " is" : "s are"} still missing.`
        : "";
      return `Draft saved. Visitors do not see it until you publish.${left}`;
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

  // The other language of this article, and whether this one translates it.
  const group = groups.data?.find((g) => g.groupId === form.groupId);
  const originalLanguage = otherLanguage(form.language);
  const other = group?.versions[originalLanguage];
  const otherId = other && other.id !== id ? other.id : null;
  const translating = Boolean(
    otherId && (!post || post.groupId !== form.groupId || (post.isTranslation ?? !locked)),
  );
  // Its own cache key: this copy must never open in that article's editor.
  const original = useQuery({
    queryKey: ["admin", "translation-source", otherId],
    queryFn: () => callAdmin<Source | null>("admin_get_post", { p_id: otherId }),
    enabled: translating,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const source = translating ? (original.data ?? null) : null;
  const copied = source ? copiedFields(form, source) : [];
  const untranslatedBody = Boolean(source && copiedBody(form, source));
  const taken = group?.versions[form.language];
  const takenId = !locked && taken && taken.id !== id ? taken.id : null;
  const originalGone =
    !locked &&
    Boolean(form.groupId) &&
    (/foreign key/i.test(status.error) || (groups.isFetchedAfterMount && !!groups.data && !group));
  // Publishing would change these for the other language too.
  const changesLiveMeta = Boolean(
    source &&
    (other?.status === "published" || other?.status === "scheduled") &&
    !sameMeta(form, liveMeta(source)),
  );

  const keepAsOriginal = () => set({ groupId: null, detach: true });

  const copyBody = () => {
    if (!source) return;
    if (
      (form.sourceHtml.trim() || form.sourceCss.trim()) &&
      !confirm("Replace the HTML and CSS you have here with the original?")
    ) {
      return;
    }
    set({ sourceHtml: source.sourceHtml, sourceCss: source.sourceCss });
    setEditorKey((k) => k + 1);
  };

  const chooseLanguage = (next: Language) => {
    set({ language: next });
    onLanguage?.(next);
  };

  const translationLink = post && !post.translations.length && !form.groupId && (
    <Link
      to="/admin/posts/create"
      search={{ group: post.groupId, lang: otherLanguage(post.language) }}
      className="ga-btn"
    >
      {step === 2
        ? "Create translation"
        : `Create ${LANGUAGE_NAMES[otherLanguage(post.language)]} translation`}
    </Link>
  );

  const categories = taxonomy.data?.categories ?? [];
  const siblings = groups.data?.filter((g) => g.groupId !== (post?.groupId ?? ownGroup)) ?? [];
  const chosen = categories.find((c) => c.id === form.categoryId);
  const issues = articleIssues({
    ...form,
    slugTaken: !slugFree,
    category: !chosen ? "none" : chosen.active ? "active" : "inactive",
    tagCount: form.tagIds.length,
    authorName: profile.data === undefined ? undefined : (profile.data?.name ?? ""),
    translationProblem: takenId
      ? `This article already has a ${LANGUAGE_NAMES[form.language]} version`
      : originalGone
        ? "The original article was deleted"
        : "",
    content,
    imagesFit: [form.featured, form.thumbnail].every((a) => !a || is16x9(a.width, a.height)),
    hasFeatured: Boolean(form.featuredAssetId),
    featuredHasAlt: Boolean(form.featured?.alt),
    hasSocialImage: Boolean(form.ogAssetId || form.featuredAssetId),
    descriptionTaken: Boolean(takenText) && takenText === description,
    siteUrl: SITE_URL,
  });
  if (untranslatedBody || copied.length) {
    issues.push({
      step: 2,
      field: "translation",
      level: "warning",
      text: `Some text is still as copied from ${LANGUAGE_NAMES[originalLanguage]}`,
    });
  }
  const errors = issues.filter((i) => i.level === "error");
  const ready = !errors.length && Boolean(taxonomy.data);

  const shown = (i: Issue) => showAll || tried.includes(i.step) || touched.includes(i.field);
  const messages = (field: string) => {
    const mine = issues.filter((i) => i.field === field);
    return {
      name: field,
      error: mine.find((i) => i.level === "error" && shown(i))?.text,
      warning: mine.find((i) => i.level === "warning")?.text,
    };
  };
  const touch = (field: string) =>
    setTouched((all) => (all.includes(field) ? all : [...all, field]));
  const slugProblem = issues.find((i) => i.field === "slug" && i.level === "error")?.text;

  const goTo = (target: number, fields: string[]) => {
    setTried((all) => (all.includes(target) ? all : [...all, target]));
    onStep(target);
    // The heading count is shown with the word count.
    setFocus({ step: target, fields: fields.map((x) => (x === "headings" ? "content" : x)) });
  };

  /** Next stays on the step while one of its required fields is not complete. */
  const next = () => {
    const here = errors.filter((i) => i.step === step);
    if (!here.length) {
      setBlocked(null);
      return onStep(step + 1);
    }
    setBlocked(step);
    goTo(
      step,
      here.map((i) => i.field),
    );
  };
  const blocking = blocked === step ? errors.filter((i) => i.step === step) : [];

  const imageRole = (role: Role, label: string, hint: string) => (
    <div className="ga-card" data-field={role}>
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
    placeholder?: string,
  ) => (
    <Field label={label} hint={hint} required={key !== "canonicalUrl"} {...messages(key)}>
      <input
        className="ga-input"
        placeholder={placeholder}
        maxLength={max}
        value={form[key]}
        onChange={(e) => {
          touch(key);
          if (key === "title" && !slugEdited) touch("slug");
          set({
            [key]: e.target.value,
            ...(key === "title" && !slugEdited ? { slug: slugify(e.target.value) } : {}),
          });
        }}
      />
    </Field>
  );

  const slugField = (
    <Field
      label="URL slug"
      required
      hint={`${SITE_URL}/blog/${form.language}/${form.slug}`}
      {...messages("slug")}
    >
      <input
        className="ga-input"
        maxLength={LIMITS.SLUG_MAX}
        value={form.slug}
        onChange={(e) => {
          setSlugEdited(true);
          touch("slug");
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

      <RequiredNote />

      <nav className="ga-steps" aria-label="Steps">
        {STEPS.map((label, i) => (
          <button
            type="button"
            key={label}
            aria-current={step === i + 1 ? "step" : undefined}
            data-missing={errors.some((e) => e.step === i + 1 && shown(e)) || undefined}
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

      {creating && !locked && !form.groupId && (
        <div className="ga-tabs" role="group" aria-label="Article language">
          {LANGUAGES.map((l) => (
            <button
              type="button"
              key={l}
              aria-pressed={form.language === l}
              onClick={() => chooseLanguage(l)}
            >
              Create as {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      )}
      {takenId && (
        <div className="ga-alert ga-actions" role="alert">
          <span>This article already has a {LANGUAGE_NAMES[form.language]} version.</span>
          <Link to="/admin/posts/$id/edit" params={{ id: takenId }}>
            Open the {LANGUAGE_NAMES[form.language]} version
          </Link>
          <button type="button" className="ga-btn ga-small" onClick={keepAsOriginal}>
            Keep as an original article
          </button>
        </div>
      )}
      {originalGone && (
        <div className="ga-alert ga-actions" role="alert">
          <span>The original article was deleted. Your text here is kept.</span>
          <button type="button" className="ga-btn ga-small" onClick={keepAsOriginal}>
            Keep as an original article
          </button>
        </div>
      )}
      {source && otherId && (
        <TranslationNotice
          original={{ id: otherId, title: source.title, language: originalLanguage }}
          copied={copied}
          untranslatedBody={untranslatedBody}
          onCopyBody={!locked && source.sourceHtml.trim() && !untranslatedBody ? copyBody : null}
        />
      )}
      {changesLiveMeta && source && (
        <div className="ga-info ga-warn ga-actions">
          <span>
            Category, content type or tags differ from the published{" "}
            {LANGUAGE_NAMES[originalLanguage]} article. They are shared, so publishing this changes
            them there too.
          </span>
          <button type="button" className="ga-btn ga-small" onClick={() => set(liveMeta(source))}>
            Use the published ones
          </button>
        </div>
      )}
      {translating && original.data === null && (
        <p className="ga-alert" role="alert">
          The original article no longer exists.
        </p>
      )}

      {step === 1 && (
        <div className="ga-card">
          {text(
            "title",
            "Article title",
            200,
            `${length(form.title)} characters · ${LIMITS.TITLE_MIN} to ${LIMITS.TITLE_MAX}`,
          )}
          {slugField}
          <div className="ga-two">
            <Field label="Content type" name="contentType" required>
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
            <Field
              label="Category"
              required
              hint={
                <Link to="/admin/categories">
                  {taxonomy.data && !categories.some((c) => c.active)
                    ? "No active category yet. Create one"
                    : "Manage categories"}
                </Link>
              }
              {...messages("category")}
            >
              <select
                className="ga-input"
                value={form.categoryId ?? ""}
                onChange={(e) => {
                  touch("category");
                  set({ categoryId: e.target.value || null });
                }}
              >
                <option value="">Choose…</option>
                {categories
                  .filter((c) => c.active || c.id === form.categoryId)
                  .map((c) => (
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
            error={messages("tags").error}
            onAdd={(ids) => {
              touch("tags");
              // An older article may have more tags than allowed now; never cut those.
              set((f) => ({
                tagIds: [...new Set([...f.tagIds, ...ids])].slice(
                  0,
                  Math.max(MAX_TAGS, f.tagIds.length),
                ),
              }));
            }}
            onRemove={(tagId) => {
              touch("tags");
              set((f) => ({ tagIds: f.tagIds.filter((x) => x !== tagId) }));
            }}
          />
          <p className="ga-muted" style={{ marginBottom: 14 }}>
            <Link to="/admin/tags">Manage tags</Link>
          </p>
          <Field
            label="Short description"
            required
            hint={`${countWords(form.summary)} words (${LIMITS.DESCRIPTION_MIN_WORDS} to ${LIMITS.DESCRIPTION_MAX_WORDS}) · ${form.summary.length}/500 characters · shown on article cards`}
            {...messages("summary")}
          >
            <textarea
              className="ga-input"
              maxLength={500}
              value={form.summary}
              onChange={(e) => {
                touch("summary");
                set({ summary: e.target.value });
              }}
            />
          </Field>
          <p className="ga-muted" data-field="author" style={{ marginBottom: 14 }}>
            Author: <strong>{profile.data?.name ?? "…"}</strong> (from your{" "}
            <Link to="/admin/profile">profile</Link>)
          </p>
          {imageRole("featured", "Featured image", "Large image at the top of the article")}
        </div>
      )}

      {step === 2 && (
        <div className="ga-card">
          <Field
            label="Language"
            required
            {...messages("translation")}
            hint={
              locked
                ? "A published article keeps its language. Create a translation for the other one."
                : undefined
            }
          >
            <select
              className="ga-input"
              disabled={locked}
              value={form.language}
              onChange={(e) => chooseLanguage(e.target.value as Language)}
            >
              {/* A translation can only be in the language that does not exist yet. */}
              {LANGUAGES.filter(
                (l) => l === form.language || (group?.versions[l]?.id ?? id) === id,
              ).map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_NAMES[l]}
                </option>
              ))}
            </select>
          </Field>

          {!locked && (
            <Field label="Original or translation">
              <select
                className="ga-input"
                value={form.groupId ?? ""}
                onChange={(e) => {
                  const next = e.target.value;
                  if (!next) return keepAsOriginal();
                  setMessage(null);
                  void hold(join(next)).catch((error) =>
                    setMessage({ ok: false, text: errorText(error) }),
                  );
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
                  {translationLink}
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
          <div data-field="content" tabIndex={-1} aria-live="polite">
            <p className="ga-muted">
              {content.words} words (at least {LIMITS.CONTENT_MIN_WORDS}) · {content.h2} H2 headings
              (at least {LIMITS.MIN_H2})
              <span className="ga-req" aria-hidden="true">
                {" *"}
              </span>
            </p>
            {issues
              .filter((i) => i.step === 4 && (i.level === "warning" || shown(i)))
              .map((i) => (
                <p key={i.text} className={i.level === "error" ? "ga-alert" : "ga-info ga-warn"}>
                  {i.text}
                </p>
              ))}
          </div>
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
            <CodeEditor
              value={form.sourceHtml}
              onChange={(sourceHtml) => {
                touch("content");
                set({ sourceHtml });
              }}
            />
          )}
          {mode === "visual" && (
            <>
              {isComplexHtml(form.sourceHtml) && (
                <p className="ga-info ga-warn">
                  This HTML has custom layout, classes or SVG drawings. Editing it here will
                  simplify it and delete the drawings. Use the code editor to keep it exactly.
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
          <div data-field="images" tabIndex={-1} />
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
        <SeoSuggestions
          form={form}
          slugLocked={Boolean(post?.publishedSlug)}
          onAccept={(patch) => set(patch)}
        />
      )}

      {step === 6 && (
        <div className="ga-card">
          <div className="ga-two">
            {text("focusKeyword", "Focus keyword", 100, "Exactly one")}
            {text(
              "secondaryKeywords",
              "Secondary keywords",
              300,
              `Comma separated · ${keywordList(form.secondaryKeywords).length} entered (${LIMITS.SECONDARY_MIN} to ${LIMITS.SECONDARY_MAX})`,
            )}
          </div>
          {text(
            "seoTitle",
            "SEO title",
            120,
            `${length(form.seoTitle || form.title)}/${LIMITS.SEO_TITLE_MAX} characters (at least ${LIMITS.SEO_TITLE_MIN}) · uses the article title when empty`,
            form.title,
          )}
          <Field
            label="Meta description"
            required
            hint={`${countWords(description)} words (${LIMITS.META_MIN_WORDS} to ${LIMITS.META_MAX_WORDS}) · ${length(description)} characters · uses the short description when empty`}
            {...messages("metaDescription")}
          >
            <textarea
              className="ga-input"
              placeholder={form.summary}
              maxLength={320}
              value={form.metaDescription}
              onChange={(e) => {
                touch("metaDescription");
                set({ metaDescription: e.target.value });
              }}
            />
          </Field>
          {slugField}
          {text(
            "canonicalUrl",
            "Canonical URL",
            300,
            "Leave empty unless the original lives somewhere else (https://…)",
          )}
          <label className="ga-check" data-field="noindex">
            <input
              type="checkbox"
              checked={form.noindex}
              onChange={(e) => set({ noindex: e.target.checked })}
            />
            Ask search engines not to index this article
          </label>
          {form.noindex && (
            <p className="ga-info ga-warn">
              This article will be hidden from search engines and left out of the sitemap.
            </p>
          )}
          <p className="ga-muted">
            Added automatically: article schema, author, publication and updated dates, language,
            and social tags. Social image is chosen in the Media step. Ranking and indexing are
            decided by search engines.
          </p>
        </div>
      )}

      {step === 7 && (
        <>
          <div className="ga-card ga-problems">
            <h2>Checks</h2>
            <p className={errors.length ? "ga-alert" : "ga-info"} role="status">
              {errors.length
                ? missing(errors.length, "publishing")
                : "All required fields are complete."}
            </p>
            {STEPS.slice(0, -1).map((label, i) => {
              const here = issues.filter((x) => x.step === i + 1);
              if (!here.length) return null;
              return (
                <section key={label} aria-label={label}>
                  <h3>
                    {i + 1}. {label}
                  </h3>
                  <ul className="ga-list">
                    {here.map((x) => (
                      <li key={x.text}>
                        <span>{x.text}</span>
                        <span className="ga-actions">
                          <span className="ga-badge">
                            {x.level === "error" ? "Required" : "Warning"}
                          </span>
                          <button
                            type="button"
                            className="ga-btn ga-small"
                            aria-label={`Fix: ${x.text}`}
                            onClick={() => goTo(x.step, [x.field])}
                          >
                            Fix
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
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
              {translationLink}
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

      {blocking.length > 0 && (
        <p className="ga-alert" role="alert">
          {missing(blocking.length, "continuing")}
        </p>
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
          onClick={next}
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
  useAdmin<PostRecord | null>("admin_get_post", { p_id: id }, { gcTime: 0, staleTime: 0 });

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
  onLanguage,
}: OpenProps & {
  language: Language;
  groupId: string | null;
  onLanguage: (language: Language) => void;
}) {
  const query = useDraft(id);
  const [backup] = useState(() => readBackup(id));
  const [translation, setTranslation] = useState<TranslationStart | null>(null);
  const [failed, setFailed] = useState<unknown>(null);
  // Only for a translation that is nowhere yet, and read once, before anything
  // can be typed. A saved draft is never filled again.
  // Text that never reached the server (version 0) is newer than the original.
  const needed = Boolean(groupId) && query.data === null && backup?.version !== 0;

  useEffect(() => {
    if (!needed || !groupId || translation) return;
    let current = true;
    loadTranslation(callAdmin, id, groupId, language).then(
      (result) => current && setTranslation(result),
      (error: unknown) => current && setFailed(error),
    );
    return () => {
      current = false;
    };
  }, [needed, groupId, translation, id, language]);

  if (query.data === undefined && !query.error) return <p className="ga-muted">Loading…</p>;
  if (query.data === undefined && groupId && !backup) return <ErrorBox error={query.error} />;
  if (needed && translation?.kind !== "ready") {
    if (failed) return <ErrorBox error={failed} />;
    if (!translation) return <p className="ga-muted">Copying details from the original…</p>;
    return (
      <div className="ga-card">
        <p className="ga-alert" role="alert">
          {translation.kind === "exists"
            ? `This article already has a ${LANGUAGE_NAMES[language]} version.`
            : "The original article no longer exists, so there is nothing to translate."}
        </p>
        <div className="ga-actions">
          {translation.kind === "exists" && (
            <Link
              to="/admin/posts/$id/edit"
              params={{ id: translation.id }}
              className="ga-btn ga-primary"
            >
              Open the {LANGUAGE_NAMES[language]} version
            </Link>
          )}
          <Link to="/admin/posts/create" search={{}} className="ga-btn">
            Start a new article
          </Link>
          <Link to="/admin/posts">All articles</Link>
        </div>
      </div>
    );
  }
  return (
    <PostEditor
      key={id}
      id={id}
      post={query.data}
      creating
      step={step}
      onStep={onStep}
      start={translation?.kind === "ready" ? translation.form : undefined}
      onLanguage={onLanguage}
      language={language}
      groupId={groupId}
    />
  );
}
