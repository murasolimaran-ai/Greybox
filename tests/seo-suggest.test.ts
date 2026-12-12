import { describe, expect, it } from "vitest";
import { countWords, LIMITS } from "../src/blog/utils/rules";
import {
  suggest,
  suggestDescription,
  suggestSlug,
  suggestTitle,
} from "../src/blog/utils/seo-suggest";

const body =
  "React server components change how we build pages. React server components run on the server and send less code to the browser. " +
  "Caching with server components keeps pages fast. Caching is easy to get wrong, so test it. ".repeat(
    3,
  ) +
  "Streaming helps users see content sooner. Streaming and caching work together.";

describe("seo suggestions", () => {
  it("picks a focus keyword from the article", () => {
    const s = suggest({ title: "React Server Components Explained", summary: "", text: body });
    expect(s.focusKeyword).toContain("server");
    expect(s.secondaryKeywords.length).toBeGreaterThan(0);
    expect(s.secondaryKeywords).not.toContain(s.focusKeyword);
  });

  it("never gives a stop word or a repeat as a keyword", () => {
    const s = suggest({ title: "The best way to cache", summary: "", text: body });
    for (const k of [s.focusKeyword, ...s.secondaryKeywords])
      expect(k).not.toMatch(/^(the|and|with)$/);
    expect(new Set(s.secondaryKeywords).size).toBe(s.secondaryKeywords.length);
  });

  it("keeps the SEO title inside the limits", () => {
    expect(
      [...suggestTitle("A".repeat(10) + " guide to short things")].length,
    ).toBeGreaterThanOrEqual(LIMITS.SEO_TITLE_MIN);
    const long = suggestTitle(
      "How to build a very fast and accessible website with modern tools and good habits",
    );
    expect([...long].length).toBeLessThanOrEqual(LIMITS.SEO_TITLE_MAX);
    expect(suggestTitle("")).toBe("");
  });

  it("builds a description of the right length, or none when the text is too short", () => {
    const d = suggestDescription("", body);
    expect(countWords(d)).toBeGreaterThanOrEqual(LIMITS.META_MIN_WORDS);
    expect(countWords(d)).toBeLessThanOrEqual(LIMITS.META_MAX_WORDS);
    expect(suggestDescription("Too short.", "Also short.")).toBe("");
  });

  it("makes a clean slug", () => {
    expect(suggestSlug("How to Build a Fast Website!")).toBe("build-fast-website");
    expect(suggestSlug("a")).toBe("");
  });
});
