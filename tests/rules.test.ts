import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { processArticle } from "../src/blog/server/sanitize";
import {
  articleIssues,
  categoryIssues,
  countWords,
  LIMITS,
  readContent,
  type ArticleFacts,
} from "../src/blog/utils/rules";

const words = (n: number, word = "word") => Array.from({ length: n }, () => word).join(" ");

const body = (count: number, headings: number) =>
  Array.from({ length: headings }, (_, i) => `<h2>Part ${i + 1}</h2>`).join("") +
  `<p>${words(count - headings * 2)}</p>`;

const good: ArticleFacts = {
  title: "A complete guide to machine learning",
  slug: "machine-learning-guide",
  language: "en",
  slugTaken: false,
  category: "active",
  tagCount: 3,
  summary: words(28, "learning"),
  authorName: "Admin",
  translationProblem: "",
  content: readContent(body(450, 4), ""),
  imagesFit: true,
  hasFeatured: true,
  featuredHasAlt: true,
  hasSocialImage: true,
  focusKeyword: "learning",
  secondaryKeywords: "models, data",
  seoTitle: "",
  metaDescription: "",
  descriptionTaken: false,
  canonicalUrl: "",
  noindex: false,
  siteUrl: "https://www.example.com",
};

const check = (patch: Partial<ArticleFacts>) => articleIssues({ ...good, ...patch });
const errors = (patch: Partial<ArticleFacts>) =>
  check(patch)
    .filter((i) => i.level === "error")
    .map((i) => i.field);
const warnings = (patch: Partial<ArticleFacts>) =>
  check(patch)
    .filter((i) => i.level === "warning")
    .map((i) => i.field);

describe("article rules", () => {
  it("accepts a complete article", () => {
    expect(errors({})).toEqual([]);
  });

  it("checks the title", () => {
    expect(errors({ title: "   ", seoTitle: good.title })).toEqual(["title"]);
    expect(errors({ title: "Short", seoTitle: good.title })).toEqual(["title"]);
    const long = "A very long title ".repeat(7);
    expect(errors({ title: long, seoTitle: good.title })).toEqual([]);
    expect(warnings({ title: long, seoTitle: good.title })).toContain("title");
  });

  it("checks slug and category", () => {
    expect(errors({ slug: "" })).toEqual(["slug"]);
    expect(errors({ slug: "ab" })).toEqual(["slug"]);
    expect(errors({ slug: "Not Valid" })).toEqual(["slug"]);
    expect(errors({ slugTaken: true })).toEqual(["slug"]);
    expect(errors({ category: "none" })).toEqual(["category"]);
    expect(errors({ category: "inactive" })).toEqual(["category"]);
  });

  it("checks the short description", () => {
    const meta = words(28, "learning");
    expect(errors({ summary: "", metaDescription: meta })).toEqual(["summary"]);
    expect(errors({ summary: words(24), metaDescription: meta })).toEqual(["summary"]);
    expect(errors({ summary: words(40), metaDescription: meta })).toEqual([]);
    expect(warnings({ summary: words(40), metaDescription: meta })).toContain("summary");
  });

  it("checks content words and headings", () => {
    expect(errors({ content: readContent(body(399, 4), "") })).toEqual(["content"]);
    expect(errors({ content: readContent(body(400, 4), "") })).toEqual([]);
    expect(errors({ content: readContent(body(500, 3), "") })).toEqual(["headings"]);
    expect(errors({ content: readContent("  ", "") })).toEqual(["content", "headings"]);
  });

  it("checks the SEO fields", () => {
    const title = "Only fifteen chars";
    expect(errors({ title })).toEqual(["seoTitle"]);
    expect(errors({ title, seoTitle: good.title })).toEqual([]);
    expect(errors({ metaDescription: words(10) })).toEqual(["metaDescription"]);
    expect(errors({ descriptionTaken: true })).toEqual(["metaDescription"]);
    expect(errors({ focusKeyword: "" })).toEqual(["focusKeyword"]);
    expect(errors({ focusKeyword: "one, two" })).toEqual(["focusKeyword"]);
    expect(errors({ secondaryKeywords: "models" })).toEqual(["secondaryKeywords"]);
    expect(errors({ secondaryKeywords: "Models, models" })).toEqual(["secondaryKeywords"]);
    expect(errors({ secondaryKeywords: "learning, models" })).toEqual(["secondaryKeywords"]);
    expect(warnings({ secondaryKeywords: "a, b, c, d, e, f" })).toContain("secondaryKeywords");
    expect(errors({ canonicalUrl: "http://x.com/a" })).toEqual(["canonicalUrl"]);
    expect(warnings({ canonicalUrl: "https://www.example.com/blog/en/other" })).toContain(
      "canonicalUrl",
    );
    expect(warnings({ noindex: true })).toContain("noindex");
  });

  it("checks tags, and treats images as optional", () => {
    expect(errors({ tagCount: 2 })).toEqual(["tags"]);
    expect(errors({ tagCount: 9 })).toEqual(["tags"]);
    expect(errors({ tagCount: 8 })).toEqual([]);
    expect(errors({ hasFeatured: false, hasSocialImage: false })).toEqual([]);
    expect(warnings({ hasFeatured: false, hasSocialImage: false })).toEqual(
      expect.arrayContaining(["featured", "og"]),
    );
  });
});

describe("readContent", () => {
  it("counts only what a reader sees", () => {
    const html = `<!doctype html><html><head><title>ignored title</title>
      <style>.a { color: red }</style></head><body>
      <script>var not = "counted words here";</script>
      <svg viewBox="0 0 10 10"><title>drawing</title><text>label words</text><path/></svg>
      <img src="https://x.com/a-long-name.png" alt="alt words not counted">
      <div hidden>secret words</div><p style="display: none">more secret</p>
      <h2>One heading</h2><p>Hel<b>lo</b> there &amp; world — 2026</p>
      <ul><li>first</li><li>second</li></ul>
      <table><tr><td>cell</td></tr></table><blockquote>quoted</blockquote></body></html>`;
    // One heading Hello there world 2026 first second cell quoted
    expect(readContent(html, "").words).toBe(10);
  });

  it("counts H2 headings, leaving out empty ones and the title", () => {
    const html = "<h1>My Title</h1><h2></h2><h2> </h2><h2>A</h2><h1>B</h1><h2>C <b>c</b></h2>";
    expect(readContent(html, "my  title").h2).toBe(3);
    expect(readContent(html, "my title").notes.length).toBeGreaterThan(0);
  });

  it("counts Tamil words and ignores symbols alone", () => {
    expect(countWords("இது ஒரு சோதனை — → • ✓")).toBe(3);
  });

  it("agrees with the page visitors receive", () => {
    const source = `<h1>Title here</h1>${body(420, 4)}<p>a<br>b &lt;c&gt; &quot;d&quot;</p>`;
    const processed = processArticle(source, "");
    expect(readContent(processed.html, "Title here").words).toBeGreaterThanOrEqual(420);
    expect(readContent(processed.html, "Title here").h2).toBe(4);
  });
});

describe("category rules", () => {
  const category = {
    id: "1",
    name: "Machine learning",
    slug: "machine-learning",
    description: words(25),
    seoTitle: "Machine learning guides and tutorials",
    seoDescription: words(28),
  };
  const fields = (patch: object, others = [category]) =>
    categoryIssues({ ...category, ...patch }, others)
      .filter((i) => i.level === "error")
      .map((i) => i.field);

  it("accepts a complete category and its own unchanged values", () => {
    expect(fields({})).toEqual([]);
  });

  it("names every missing field", () => {
    expect(
      fields({ name: "", slug: "", description: "", seoTitle: "", seoDescription: "" }),
    ).toEqual(["name", "slug", "description", "seoTitle", "seoDescription"]);
  });

  it("rejects duplicates and wrong lengths", () => {
    expect(fields({ id: "2", slug: "other" })).toEqual(["name"]);
    expect(fields({ id: "2", name: "Other" })).toEqual(["slug"]);
    expect(fields({ description: words(19) })).toEqual(["description"]);
    expect(fields({ description: words(41) })).toEqual(["description"]);
    expect(fields({ seoDescription: words(36) })).toEqual(["seoDescription"]);
  });
});

describe("database rules", () => {
  it("use the same numbers", () => {
    const sql = readFileSync("supabase/migrations/20261211000017_publish_rules.sql", "utf8");
    const L = LIMITS;
    for (const part of [
      `char_length(trim(r.title)) < ${L.TITLE_MIN}`,
      `char_length(r.slug) not between ${L.SLUG_MIN} and ${L.SLUG_MAX}`,
      `v_count not between ${L.TAG_MIN} and ${L.TAG_MAX}`,
      `private.word_count(r.summary) < ${L.DESCRIPTION_MIN_WORDS}`,
      `v_count < ${L.CONTENT_MIN_WORDS}`,
      `v_count < ${L.MIN_H2}`,
      `char_length(v_seo) < ${L.SEO_TITLE_MIN}`,
      `private.word_count(v_meta) < ${L.META_MIN_WORDS}`,
      `v_count < ${L.SECONDARY_MIN}`,
      `char_length(v_name) not between ${L.CATEGORY_NAME_MIN} and ${L.CATEGORY_NAME_MAX}`,
      `char_length(v_slug) not between ${L.CATEGORY_SLUG_MIN} and ${L.CATEGORY_SLUG_MAX}`,
      `private.word_count(v_description) not between ${L.CATEGORY_DESCRIPTION_MIN_WORDS} and ${L.CATEGORY_DESCRIPTION_MAX_WORDS}`,
      `private.word_count(v_seo_description) not between ${L.CATEGORY_META_MIN_WORDS} and ${L.CATEGORY_META_MAX_WORDS}`,
    ]) {
      expect(sql).toContain(part);
    }
  });
});
