/** The editor's form, and what a translation takes over from the other language. */
import type { PostInput } from "@/admin/server/admin.functions";
import type { Asset, Language } from "@/blog/types";
import { slugify } from "@/blog/utils/slug";

export type Form = PostInput & {
  featured: Asset | null;
  thumbnail: Asset | null;
  og: Asset | null;
};

/** Category, content type and tags belong to both languages together. */
export type Meta = Pick<Form, "contentType" | "categoryId" | "tagIds">;

/** What admin_get_post returns for the article being translated. */
export type Source = Form & {
  /** The stored category, type and tags, without changes still waiting for Update. */
  groupMeta?: Meta;
};

export type Groups = {
  groupId: string;
  versions: Partial<Record<Language, { id: string; title: string; status: string }>>;
}[];

export const otherLanguage = (language: Language): Language => (language === "en" ? "tl" : "en");

export const emptyForm = (id: string, language: Language, groupId: string | null): Form => ({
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

/** Text that is written in one language and has to be translated. */
const TEXT = [
  ["title", "Article title"],
  ["summary", "Short description"],
  ["seoTitle", "SEO title"],
  ["metaDescription", "Meta description"],
  ["focusKeyword", "Focus keyword"],
  ["secondaryKeywords", "Secondary keywords"],
] as const;

export const liveMeta = (source: Source): Meta => {
  const { contentType, categoryId, tagIds } = source.groupMeta ?? source;
  return { contentType, categoryId, tagIds };
};

/**
 * Fills only what is still empty, so nothing typed is replaced. The article body,
 * canonical URL and noindex are never taken over.
 */
export function inheritFields(form: Form, source: Source): Partial<Form> {
  const out: Partial<Form> = {};
  for (const [key] of TEXT) {
    if (!form[key].trim() && source[key].trim()) out[key] = source[key];
  }
  const meta = liveMeta(source);
  if (!form.categoryId) out.categoryId = meta.categoryId;
  if (!form.tagIds.length) out.tagIds = meta.tagIds;
  // "article" is what an untouched form has.
  if (form.contentType === "article") out.contentType = meta.contentType;
  for (const role of ["featured", "thumbnail", "og"] as const) {
    const key = `${role}AssetId` as const;
    if (!form[key] && source[key]) {
      out[key] = source[key];
      out[role] = source[role];
    }
  }
  return out;
}

/** Labels of the text fields that still read exactly like the other language. */
export const copiedFields = (form: Form, source: Form): string[] =>
  TEXT.filter(([key]) => form[key].trim() && form[key].trim() === source[key].trim()).map(
    ([, label]) => label,
  );

export const copiedBody = (form: Form, source: Form): boolean =>
  Boolean(form.sourceHtml.trim()) && form.sourceHtml.trim() === source.sourceHtml.trim();

export const sameMeta = (a: Meta, b: Meta): boolean =>
  a.contentType === b.contentType &&
  a.categoryId === b.categoryId &&
  [...a.tagIds].sort().join() === [...b.tagIds].sort().join();

/** The slug, or the slug with -2, -3, … when the language already uses it. */
export async function freeSlug(
  base: string,
  isFree: (slug: string) => Promise<boolean>,
): Promise<string> {
  if (!base) return "";
  let slug = base;
  for (let n = 2; n <= 50 && !(await isFree(slug)); n += 1) slug = `${base}-${n}`;
  return slug;
}

/** True while the slug is still the automatic one, so it keeps following the title. */
export function followsTitle(slug: string, title: string, translation: boolean): boolean {
  const base = slugify(title);
  if (!slug || slug === base) return true;
  // A translation may have been numbered to keep it unique.
  return (
    translation && slug.startsWith(`${base}-`) && /^\d{1,2}$/.test(slug.slice(base.length + 1))
  );
}

export type TranslationStart =
  { kind: "ready"; form: Form } | { kind: "exists"; id: string } | { kind: "gone" };

type Call = <T>(
  fn: "admin_languages" | "admin_get_post" | "admin_slug_available",
  args?: Record<string, unknown>,
) => Promise<T>;

/** Reads the original and builds the new translation. Writes nothing. */
export async function loadTranslation(
  call: Call,
  id: string,
  groupId: string,
  language: Language,
): Promise<TranslationStart> {
  const groups = await call<Groups>("admin_languages");
  const versions = groups.find((g) => g.groupId === groupId)?.versions;
  const own = versions?.[language];
  if (own && own.id !== id) return { kind: "exists", id: own.id };
  const original = versions?.[otherLanguage(language)];
  const source = original
    ? await call<Source | null>("admin_get_post", { p_id: original.id })
    : null;
  if (!source) return { kind: "gone" };

  const empty = emptyForm(id, language, groupId);
  const form = { ...empty, ...inheritFields(empty, source) };
  form.slug = await freeSlug(slugify(form.title), (slug) =>
    call<boolean>("admin_slug_available", { p_lang: language, p_slug: slug, p_exclude: id }),
  );
  return { kind: "ready", form };
}
