import { describe, expect, it } from "vitest";

import { processArticle } from "@/blog/server/sanitize";
import { scopeCss } from "@/blog/server/scope-css";

describe("processArticle", () => {
  it("removes scripts, handlers, javascript links, frames and forms", () => {
    const { html, warnings } = processArticle(
      `<p onclick="x()">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">a</a>
       <iframe src="https://x.test"></iframe><form><input></form><svg onload="x()"></svg>
       <img src="x" onerror="alert(1)">`,
      "",
    );
    expect(html).not.toMatch(
      /script|onclick|onerror|onload|javascript:|<iframe|<form|<input|<svg/i,
    );
    expect(warnings.length).toBeGreaterThan(3);
  });

  it("keeps formatting, turns h1 into h2 and builds a table of contents", () => {
    const { html, toc } = processArticle(
      "<h1>Intro</h1><h3>Intro</h3><table><tr><td>1</td></tr></table><pre><code>a &lt; b</code></pre>",
      "",
    );
    expect(toc).toEqual([
      { id: "intro", text: "Intro", level: 2 },
      { id: "intro-2", text: "Intro", level: 3 },
    ]);
    expect(html).toContain("<table>");
    expect(html).toContain("a &lt; b");
  });

  it("flags images whose files were not uploaded", () => {
    const { html, warnings } = processArticle('<img src="images/a.png"><img src="/logo.png">', "");
    expect(html).toContain('data-missing="images/a.png"');
    expect(html).toContain('src="/logo.png"');
    expect(warnings.join()).toContain("1 image(s)");
  });

  it("drops dangerous inline styles and keeps safe ones", () => {
    const { html } = processArticle(
      '<div style="position:fixed;background:url(https://x.test/a);color:red">x</div>',
      "",
    );
    expect(html).toContain("color:red");
    expect(html).not.toMatch(/position|url\(/);
  });

  it("collects style blocks and the document body", () => {
    const { html, css } = processArticle(
      "<html><head><title>T</title><style>p{color:red}</style></head><body><p>x</p></body></html>",
      "",
    );
    expect(html).toBe("<p>x</p>");
    expect(css).toContain(".gb-article p");
  });
});

describe("scopeCss", () => {
  const css = (source: string) => scopeCss(source).css;

  it("prefixes every selector so the header and footer are unreachable", () => {
    expect(css("header, body .x, :root { color: red }")).toContain(
      ".gb-article header, .gb-article .x, .gb-article",
    );
    expect(css("body ~ footer { display:none }")).toBe("");
    expect(css("@media (min-width:1px){ footer{color:red} }")).toContain(".gb-article footer");
  });

  it("removes imports, fixed positioning and unsafe urls", () => {
    const out = css(
      "@import url(https://x.test/a.css); a{position:fixed;background:url(javascript:1);width:1px}",
    );
    expect(out).not.toMatch(/import|fixed|javascript/);
    expect(out).toContain("width:1px");
  });

  it("cannot close its own style element", () => {
    expect(css('a::after{content:"</style><script>1</script>"}')).not.toContain("</style");
  });

  it("reports broken CSS instead of passing it on", () => {
    expect(scopeCss("a { color: red")).toEqual({ css: "", error: true });
  });
});
