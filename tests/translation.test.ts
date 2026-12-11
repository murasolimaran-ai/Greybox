import { describe, expect, it, vi } from "vitest";

import {
  copiedBody,
  copiedFields,
  emptyForm,
  followsTitle,
  freeSlug,
  inheritFields,
  loadTranslation,
  type Source,
} from "../src/admin/editor/translation";
import { languageAlternates } from "../src/blog/utils/head";

const source: Source = {
  ...emptyForm("source", "en", "group"),
  slug: "hello-world",
  title: "Hello world",
  summary: "A summary",
  contentType: "tutorial",
  categoryId: "pending-category",
  tagIds: ["pending-tag"],
  groupMeta: { contentType: "news", categoryId: "category", tagIds: ["tag"] },
  sourceHtml: "<p>Hello</p>",
  sourceCss: "p{}",
  canonicalUrl: "https://example.com/a",
  noindex: true,
  ogAssetId: "asset",
};

const call = (versions: object, taken: string[] = []) =>
  vi.fn(async (fn: string, args?: Record<string, unknown>) => {
    if (fn === "admin_languages") return [{ groupId: "group", versions }];
    if (fn === "admin_get_post") return source;
    return !taken.includes(args?.["p_slug"] as string);
  }) as never;

describe("a new translation", () => {
  it("takes over details, but not the body, canonical URL or noindex", async () => {
    const result = await loadTranslation(
      call({ en: { id: "source" } }, ["hello-world", "hello-world-2"]),
      "new",
      "group",
      "tl",
    );
    expect(result).toMatchObject({
      kind: "ready",
      form: {
        id: "new",
        language: "tl",
        title: "Hello world",
        slug: "hello-world-3",
        summary: "A summary",
        contentType: "news",
        categoryId: "category",
        tagIds: ["tag"],
        ogAssetId: "asset",
        sourceHtml: "",
        sourceCss: "",
        canonicalUrl: "",
        noindex: false,
      },
    });
  });

  it("reports an existing version or a deleted original", async () => {
    const both = { en: { id: "source" }, tl: { id: "other" } };
    expect(await loadTranslation(call(both), "new", "group", "tl")).toEqual({
      kind: "exists",
      id: "other",
    });
    expect(await loadTranslation(call({}), "new", "gone", "tl")).toEqual({ kind: "gone" });
  });

  it("never replaces what was typed", () => {
    const typed = { ...emptyForm("new", "tl", null), title: "Vanakkam", categoryId: "mine" };
    const patch = inheritFields(typed, source);
    expect(patch).not.toHaveProperty("title");
    expect(patch).not.toHaveProperty("categoryId");
    expect(patch.summary).toBe("A summary");
  });

  it("knows what is still copied", () => {
    const form = { ...source, title: "Vanakkam" };
    expect(copiedFields(form, source)).toEqual(["Short description"]);
    expect(copiedBody(form, source)).toBe(true);
    expect(copiedBody({ ...form, sourceHtml: "" }, source)).toBe(false);
  });

  it("numbers a taken slug and keeps following the title", async () => {
    expect(await freeSlug("", async () => false)).toBe("");
    expect(await freeSlug("a", async (s) => s === "a-2")).toBe("a-2");
    expect(followsTitle("hello-world-2", "Hello world", true)).toBe(true);
    expect(followsTitle("hello-world-2", "Hello world", false)).toBe(false);
    expect(followsTitle("my-own", "Hello world", true)).toBe(false);
  });
});

describe("hreflang", () => {
  const article = {
    language: "tl" as const,
    slug: "vanakkam",
    noindex: false,
    canonicalUrl: "",
    translations: [{ language: "en" as const, slug: "hello", noindex: false }],
  };

  it("links both versions and x-default to English", () => {
    expect(languageAlternates(article).map((l) => [l.hrefLang, l.href])).toEqual([
      ["en", "https://www.greybox.company/blog/en/hello"],
      ["ta-Latn", "https://www.greybox.company/blog/tl/vanakkam"],
      ["x-default", "https://www.greybox.company/blog/en/hello"],
    ]);
  });

  it("is left out when a version is missing or hidden, or the original is elsewhere", () => {
    const hidden = [{ language: "en" as const, slug: "hello", noindex: true }];
    for (const change of [
      { translations: [] },
      { translations: hidden },
      { noindex: true },
      { canonicalUrl: "https://example.com/a" },
    ]) {
      expect(languageAlternates({ ...article, ...change })).toEqual([]);
    }
  });
});
