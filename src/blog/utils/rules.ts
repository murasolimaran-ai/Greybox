/**
 * The publishing rules, used by the article editor and the category form.
 * The database enforces the same numbers (migration 17), so change both;
 * tests/rules.test.ts fails when they differ.
 */
import { Parser } from "htmlparser2";

import { SLUG_PATTERN } from "./slug";

export const LIMITS = {
  TITLE_MIN: 10,
  TITLE_MAX: 100,
  SLUG_MIN: 3,
  SLUG_MAX: 120,
  DESCRIPTION_MIN_WORDS: 25,
  DESCRIPTION_MAX_WORDS: 35,
  CONTENT_MIN_WORDS: 400,
  MIN_H2: 4,
  SEO_TITLE_MIN: 30,
  SEO_TITLE_MAX: 60,
  META_MIN_WORDS: 25,
  META_MAX_WORDS: 35,
  META_MIN_CHARS: 140,
  META_MAX_CHARS: 160,
  SECONDARY_MIN: 2,
  SECONDARY_MAX: 5,
  TAG_MIN: 3,
  TAG_MAX: 8,
  CATEGORY_NAME_MIN: 3,
  CATEGORY_NAME_MAX: 60,
  CATEGORY_SLUG_MIN: 3,
  CATEGORY_SLUG_MAX: 80,
  CATEGORY_DESCRIPTION_MIN_WORDS: 20,
  CATEGORY_DESCRIPTION_MAX_WORDS: 40,
  CATEGORY_META_MIN_WORDS: 25,
  CATEGORY_META_MAX_WORDS: 35,
} as const;

// A letter or digit of any script; punctuation, arrows and symbols alone are no word.
const WORD = /[A-Za-z0-9À-῿Ⰰ-퟿]/;

export const countWords = (text: string) => text.split(/\s+/).filter((w) => WORD.test(w)).length;

/** Characters as a person counts them, and as the database does. */
export const length = (text: string) => [...text.trim()].length;

export const keywordList = (text: string) => {
  const found = new Map<string, string>();
  for (const part of text.split(/[,;\n]+/)) {
    const word = part.replace(/\s+/g, " ").trim();
    if (word && !found.has(word.toLowerCase())) found.set(word.toLowerCase(), word);
  }
  return [...found.values()];
};

const same = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

// Tags inside a word do not split it. Every other tag does.
const INLINE = new Set(
  "a abbr b cite code del em font i ins kbd mark q s samp small span strong sub sup time u".split(
    " ",
  ),
);
// Nothing in these is article text.
const NOT_TEXT = new Set(
  "script style svg math template noscript iframe object textarea option select button title".split(
    " ",
  ),
);

export type Content = {
  words: number;
  h2: number;
  text: string;
  /** Things worth fixing that never block publishing. */
  notes: string[];
};

/** Counts what a reader can see: no code, styles, drawings, attributes or hidden blocks. */
export function readContent(html: string, title: string): Content {
  const hidden: boolean[] = [];
  let skipped = 0;
  let text = "";
  let heading: { level: number; text: string } | null = null;
  const headings: { level: number; text: string }[] = [];
  let noAlt = 0;
  let missing = 0;

  const parser = new Parser({
    onopentag(name, attribs) {
      const skip =
        NOT_TEXT.has(name) ||
        "hidden" in attribs ||
        /display\s*:\s*none|visibility\s*:\s*hidden/i.test(attribs["style"] ?? "");
      hidden.push(skip);
      if (skip) skipped++;
      if (!INLINE.has(name)) text += " ";
      if (skipped) return;
      if (/^h[1-6]$/.test(name)) heading = { level: Number(name[1]), text: "" };
      if (name === "img") {
        if (!attribs["alt"]?.trim()) noAlt++;
        const src = attribs["src"] ?? "";
        if (src && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(src)) missing++;
      }
    },
    ontext(part) {
      if (skipped) return;
      text += part;
      if (heading) heading.text += part;
    },
    onclosetag(name) {
      if (hidden.pop()) skipped--;
      if (!INLINE.has(name)) text += " ";
      if (heading && name === `h${heading.level}`) {
        headings.push(heading);
        heading = null;
      }
    },
  });
  parser.end(html);

  // The visitor's page turns H1 into H2. One that repeats the title does not count.
  const sections = headings.filter(
    (h) => h.level <= 2 && same(h.text) && same(h.text) !== same(title),
  );
  const names = headings.map((h) => same(h.text)).filter(Boolean);
  const notes: string[] = [];
  if (headings.some((h) => h.level === 1)) {
    notes.push("H1 in the content is shown as H2; the article title is already the page heading");
  }
  if (headings.some((h) => !same(h.text))) notes.push("There is an empty heading");
  if (new Set(names).size < names.length) notes.push("Some headings are repeated");
  if (headings.some((h, i) => h.level > Math.max(headings[i - 1]?.level ?? 2, 1) + 1)) {
    notes.push("Heading levels skip a step (for example H2 straight to H4)");
  }
  if (noAlt) notes.push(`${noAlt} image(s) in the content have no alt text`);
  if (missing) notes.push(`${missing} image(s) point to files that were not uploaded`);

  return { words: countWords(text), h2: sections.length, text, notes };
}

export type Issue = {
  /** Editor step, 1 to 6. */
  step: number;
  field: string;
  level: "error" | "warning";
  text: string;
};

export type ArticleFacts = {
  title: string;
  slug: string;
  language: string;
  /** Message from the live uniqueness check, or empty. */
  slugTaken: boolean;
  category: "none" | "inactive" | "active";
  tagCount: number;
  summary: string;
  /** undefined while the profile is loading. */
  authorName: string | undefined;
  translationProblem: string;
  content: Content;
  imagesFit: boolean;
  hasFeatured: boolean;
  featuredHasAlt: boolean;
  hasSocialImage: boolean;
  focusKeyword: string;
  secondaryKeywords: string;
  seoTitle: string;
  metaDescription: string;
  descriptionTaken: boolean;
  canonicalUrl: string;
  noindex: boolean;
  siteUrl: string;
};

export const CANONICAL_PATTERN = /^https:\/\/\S+\.\S+$/;

export function articleIssues(a: ArticleFacts): Issue[] {
  const out: Issue[] = [];
  const add = (level: Issue["level"]) => (step: number, field: string, text: string) =>
    out.push({ step, field, level, text });
  const error = add("error");
  const warn = add("warning");

  const title = length(a.title);
  if (!title) error(1, "title", "Enter the article title");
  else if (title < LIMITS.TITLE_MIN) {
    error(1, "title", `The title needs at least ${LIMITS.TITLE_MIN} characters (now ${title})`);
  } else if (title > LIMITS.TITLE_MAX) {
    warn(1, "title", `The title is longer than ${LIMITS.TITLE_MAX} characters`);
  }

  if (!a.slug) error(1, "slug", "Enter a URL slug");
  else if (!SLUG_PATTERN.test(a.slug)) error(1, "slug", "Use a-z, 0-9 and single dashes");
  else if (a.slug.length < LIMITS.SLUG_MIN || a.slug.length > LIMITS.SLUG_MAX) {
    error(1, "slug", `The slug needs ${LIMITS.SLUG_MIN} to ${LIMITS.SLUG_MAX} characters`);
  } else if (a.slugTaken) error(1, "slug", "Already used by another article in this language");

  if (a.category === "none") error(1, "category", "Choose a category");
  if (a.category === "inactive") {
    error(1, "category", "This category is inactive. Choose an active one");
  }

  if (a.tagCount < LIMITS.TAG_MIN) {
    error(1, "tags", `Add at least ${LIMITS.TAG_MIN} tags (now ${a.tagCount})`);
  } else if (a.tagCount > LIMITS.TAG_MAX) {
    error(1, "tags", `Remove tags: no more than ${LIMITS.TAG_MAX} (now ${a.tagCount})`);
  }

  const summary = countWords(a.summary);
  if (!summary) error(1, "summary", "Write the short description");
  else if (summary < LIMITS.DESCRIPTION_MIN_WORDS) {
    error(
      1,
      "summary",
      `The short description needs at least ${LIMITS.DESCRIPTION_MIN_WORDS} words (now ${summary})`,
    );
  } else if (summary > LIMITS.DESCRIPTION_MAX_WORDS) {
    warn(
      1,
      "summary",
      `The short description is over ${LIMITS.DESCRIPTION_MAX_WORDS} words (now ${summary})`,
    );
  }

  if (a.authorName !== undefined && !a.authorName.trim()) {
    error(1, "author", "Add your name on the Profile page");
  }

  if (a.translationProblem) error(2, "translation", a.translationProblem);

  const { words, h2, notes } = a.content;
  if (!words) error(4, "content", "Add the article content");
  else if (words < LIMITS.CONTENT_MIN_WORDS) {
    error(
      4,
      "content",
      `The content needs at least ${LIMITS.CONTENT_MIN_WORDS} words (now ${words})`,
    );
  }
  if (h2 < LIMITS.MIN_H2) {
    error(4, "headings", `Add at least ${LIMITS.MIN_H2} H2 headings (now ${h2})`);
  }
  for (const note of notes) warn(4, "content", note);

  if (!a.imagesFit) error(5, "images", "Crop the featured and thumbnail images to 16:9");
  if (!a.hasFeatured) warn(5, "featured", "No featured image");
  else if (!a.featuredHasAlt) warn(5, "featured", "The featured image has no alt text");
  if (!a.hasSocialImage) warn(5, "og", "No social sharing image");

  const seoTitle = length(a.seoTitle) ? a.seoTitle : a.title;
  const seoLength = length(seoTitle);
  if (seoLength < LIMITS.SEO_TITLE_MIN) {
    error(
      6,
      "seoTitle",
      `The SEO title needs at least ${LIMITS.SEO_TITLE_MIN} characters (now ${seoLength})`,
    );
  } else if (seoLength > LIMITS.SEO_TITLE_MAX) {
    warn(6, "seoTitle", `The SEO title is over ${LIMITS.SEO_TITLE_MAX} characters`);
  }

  const meta = a.metaDescription.trim() || a.summary.trim();
  const metaWords = countWords(meta);
  if (metaWords < LIMITS.META_MIN_WORDS) {
    error(
      6,
      "metaDescription",
      `The meta description needs at least ${LIMITS.META_MIN_WORDS} words (now ${metaWords})`,
    );
  } else if (a.descriptionTaken) {
    error(6, "metaDescription", "Another article already uses this meta description");
  } else {
    if (metaWords > LIMITS.META_MAX_WORDS) {
      warn(6, "metaDescription", `The meta description is over ${LIMITS.META_MAX_WORDS} words`);
    }
    if (length(meta) < LIMITS.META_MIN_CHARS || length(meta) > LIMITS.META_MAX_CHARS) {
      warn(
        6,
        "metaDescription",
        `About ${LIMITS.META_MIN_CHARS}–${LIMITS.META_MAX_CHARS} characters shows best in search results (now ${length(meta)})`,
      );
    }
  }

  const focus = a.focusKeyword.trim();
  if (!focus) error(6, "focusKeyword", "Enter the focus keyword");
  else if (/[,;\n]/.test(focus)) error(6, "focusKeyword", "Enter only one focus keyword");
  else if (!`${seoTitle} ${meta} ${a.content.text}`.toLowerCase().includes(focus.toLowerCase())) {
    warn(6, "focusKeyword", "The focus keyword does not appear in the title, description or text");
  }

  const secondary = keywordList(a.secondaryKeywords).filter((k) => same(k) !== same(focus));
  if (secondary.length < LIMITS.SECONDARY_MIN) {
    error(
      6,
      "secondaryKeywords",
      `Add at least ${LIMITS.SECONDARY_MIN} different secondary keywords (now ${secondary.length})`,
    );
  } else if (secondary.length > LIMITS.SECONDARY_MAX) {
    warn(6, "secondaryKeywords", `More than ${LIMITS.SECONDARY_MAX} secondary keywords`);
  }

  if (a.canonicalUrl) {
    if (!CANONICAL_PATTERN.test(a.canonicalUrl)) {
      error(6, "canonicalUrl", "The canonical URL must start with https://");
    } else if (
      a.canonicalUrl.startsWith(a.siteUrl) &&
      a.canonicalUrl !== `${a.siteUrl}/blog/${a.language}/${a.slug}`
    ) {
      warn(6, "canonicalUrl", "The canonical URL points to another page of this site");
    }
  }
  if (a.noindex) warn(6, "noindex", "Search engines are asked not to index this article");

  return out;
}

export type CategoryFacts = {
  id: string;
  name: string;
  slug: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
};

export function categoryIssues(c: CategoryFacts, all: CategoryFacts[]) {
  const out: Omit<Issue, "step">[] = [];
  const error = (field: string, text: string) => out.push({ field, level: "error", text });
  const others = all.filter((o) => o.id !== c.id);

  const name = length(c.name);
  if (name < LIMITS.CATEGORY_NAME_MIN || name > LIMITS.CATEGORY_NAME_MAX) {
    error(
      "name",
      name
        ? `The name needs ${LIMITS.CATEGORY_NAME_MIN} to ${LIMITS.CATEGORY_NAME_MAX} characters`
        : "Enter the category name",
    );
  } else if (others.some((o) => same(o.name) === same(c.name))) {
    error("name", "A category with this name already exists");
  }

  if (!c.slug) error("slug", "Enter a URL slug");
  else if (!SLUG_PATTERN.test(c.slug)) error("slug", "Use a-z, 0-9 and single dashes");
  else if (c.slug.length < LIMITS.CATEGORY_SLUG_MIN || c.slug.length > LIMITS.CATEGORY_SLUG_MAX) {
    error(
      "slug",
      `The slug needs ${LIMITS.CATEGORY_SLUG_MIN} to ${LIMITS.CATEGORY_SLUG_MAX} characters`,
    );
  } else if (others.some((o) => o.slug === c.slug)) error("slug", "This slug is already used");

  const between = (field: string, label: string, text: string, min: number, max: number) => {
    const words = countWords(text);
    if (words < min || words > max)
      error(field, `${label} needs ${min} to ${max} words (now ${words})`);
  };
  between(
    "description",
    "The description",
    c.description,
    LIMITS.CATEGORY_DESCRIPTION_MIN_WORDS,
    LIMITS.CATEGORY_DESCRIPTION_MAX_WORDS,
  );

  const seo = length(c.seoTitle);
  if (!seo) error("seoTitle", "Enter the SEO title");
  else if (seo < LIMITS.SEO_TITLE_MIN || seo > LIMITS.SEO_TITLE_MAX) {
    out.push({
      field: "seoTitle",
      level: "warning",
      text: `${LIMITS.SEO_TITLE_MIN}–${LIMITS.SEO_TITLE_MAX} characters is best (now ${seo})`,
    });
  }
  between(
    "seoDescription",
    "The SEO description",
    c.seoDescription,
    LIMITS.CATEGORY_META_MIN_WORDS,
    LIMITS.CATEGORY_META_MAX_WORDS,
  );
  return out;
}

export const missing = (count: number, doing: string) =>
  `Please complete ${count} required field${count === 1 ? "" : "s"} before ${doing}.`;
