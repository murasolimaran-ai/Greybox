import { describe, expect, it } from "vitest";

import { analyzePackage, applyMapping, resolveRef, safePath } from "@/admin/editor/package-assets";
import { slugify, SLUG_PATTERN } from "@/blog/utils/slug";

const files = [
  "post/index.html",
  "post/css/a.css",
  "post/img/a.png",
  "post/other/a.png",
  "post/bg.png",
];
const html = `<html><head><link rel="stylesheet" href="css/a.css"></head><body>
<img src="img/a.png"><img src="missing/a.png"><a href="/contact">c</a>
<img src="https://example.com/x.png"></body></html>`;
const read = (path: string) => (path.endsWith(".css") ? "p{background:url('../bg.png')}" : html);

describe("ZIP asset mapping", () => {
  it("matches by exact relative path and reports missing and duplicates", () => {
    const result = analyzePackage("post/index.html", html, files, read);
    const matches = Object.fromEntries(result.references.map((r) => [r.path, r.match]));
    expect(matches).toEqual({
      "post/img/a.png": "post/img/a.png",
      "post/missing/a.png": null,
      "post/bg.png": "post/bg.png",
    });
    expect(result.stylesheets).toEqual(["post/css/a.css"]);
    expect(result.duplicates[0]?.name).toBe("a.png");
  });

  it("rewrites only mapped references", () => {
    const urls = new Map([
      ["post/img/a.png", "https://cdn.test/a.png"],
      ["post/bg.png", "https://cdn.test/bg.png"],
    ]);
    const out = applyMapping("post/index.html", html, ["post/css/a.css"], read, urls);
    expect(out.html).toContain('src="https://cdn.test/a.png"');
    expect(out.html).toContain('src="missing/a.png"');
    expect(out.html).toContain('href="/contact"');
    expect(out.css).toContain('url("https://cdn.test/bg.png")');
  });

  it("rejects unsafe archive paths", () => {
    for (const bad of ["../a", "a/../../b", "/etc/passwd", "C:\\x", "__MACOSX/a", "a/.env"]) {
      expect(safePath(bad)).toBeNull();
    }
    expect(resolveRef("a/index.html", "../../x.png")).toBeNull();
    expect(resolveRef("a/index.html", "./b%20c.png?v=1")).toBe("a/b c.png");
  });
});

describe("slugify", () => {
  it("makes valid slugs", () => {
    expect(slugify("  Hello, World & Café!  ")).toBe("hello-world-and-cafe");
    expect(SLUG_PATTERN.test(slugify("x".repeat(99) + " y"))).toBe(true);
  });
});
