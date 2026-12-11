import { Parser } from "htmlparser2";
import { describe, expect, it } from "vitest";

import { buildRss, buildSitemap, type FeedItem } from "../src/blog/server/feed-xml";

const SITE = "https://www.example.com";

/** Throws when a tag is left open or closed in the wrong order. */
function parse(text: string) {
  const open: string[] = [];
  const values: Record<string, string[]> = {};
  let current = "";
  const parser = new Parser(
    {
      onopentag: (name) => {
        open.push(name);
        current = "";
      },
      ontext: (t) => (current += t),
      onclosetag: (name) => {
        if (open.pop() !== name) throw new Error(`badly nested ${name}`);
        (values[name] ??= []).push(current);
      },
    },
    { xmlMode: true, decodeEntities: true },
  );
  parser.end(text);
  expect(open).toEqual([]);
  return values;
}

describe("sitemap", () => {
  const out = buildSitemap(SITE, [{ path: "/", updatedAt: "2026-12-10" }, { path: "/work" }], {
    articles: [
      { language: "en", slug: "one", updatedAt: "2026-12-11T05:00:00.123456+00:00" },
      { language: "tl", slug: "two", updatedAt: "2026-12-09T05:00:00+00:00" },
      { language: "en", slug: "one", updatedAt: "2026-12-11T05:00:00+00:00" },
      {
        language: "en",
        slug: "elsewhere",
        updatedAt: "2026-12-11T05:00:00+00:00",
        canonicalUrl: "https://other.example.org/x",
      },
    ],
    categories: ["web"],
    categoryDates: { web: "2026-12-09T05:00:00+00:00" },
  });

  it("lists each address once and leaves out foreign canonicals", () => {
    const urls = parse(out)["loc"]!;
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain(`${SITE}/`);
    expect(urls).toContain(`${SITE}/blog/en/one`);
    expect(urls).toContain(`${SITE}/blog/tl/two`);
    expect(urls).toContain(`${SITE}/blog/category/web`);
    expect(out).not.toContain("elsewhere");
    expect(out).not.toMatch(/priority|changefreq/);
  });

  it("uses real dates only", () => {
    expect(out).toContain(`<loc>${SITE}/blog/en/one</loc><lastmod>2026-12-11T05:00:00Z</lastmod>`);
    expect(out).toContain(`<loc>${SITE}/work</loc></url>`);
  });
});

describe("rss", () => {
  const item = (over: Partial<FeedItem>): FeedItem => ({
    id: "0b0f1c1e-0000-4000-8000-000000000001",
    language: "en",
    slug: "one",
    title: "A & B <script>\u0007",
    summary: "\tShort",
    publishedAt: "2026-12-09T05:00:00+00:00",
    updatedAt: "2026-12-11T05:00:00+00:00",
    category: "Web",
    canonicalUrl: "",
    image: "g/u/cover.webp",
    author: "Writer",
    ...over,
  });
  const out = buildRss(
    SITE,
    [
      item({}),
      item({
        id: "0b0f1c1e-0000-4000-8000-000000000002",
        slug: "newer",
        language: "tl",
        publishedAt: "2026-12-10T05:00:00+00:00",
        image: null,
        author: null,
      }),
    ],
    (path) => `https://files.example.com/${path}`,
  );

  it("is valid, newest first, with a stable id", () => {
    const v = parse(out);
    expect(v["link"]!.slice(1)).toEqual([`${SITE}/blog/tl/newer`, `${SITE}/blog/en/one`]);
    expect(v["guid"]![1]).toBe("urn:uuid:0b0f1c1e-0000-4000-8000-000000000001");
    expect(v["title"]![2]).toBe("A & B <script>");
    expect(v["description"]![2]).toBe("Short");
    expect(v["dc:creator"]).toEqual(["Writer"]);
    expect(v["dc:language"]).toEqual(["ta-Latn", "en"]);
    expect(out).toContain('type="image/webp"');
    expect(out).not.toContain("<author>");
  });
});
