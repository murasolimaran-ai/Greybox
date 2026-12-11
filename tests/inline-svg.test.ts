import { describe, expect, it } from "vitest";

import { processArticle } from "@/blog/server/sanitize";

const run = (html: string) => processArticle(html, "");

describe("SVG inside article HTML", () => {
  it("keeps a drawing with its case, gradients, classes and text", () => {
    const source = `<p>Before</p><svg viewBox="0 0 10 10" width="200" xmlns="http://www.w3.org/2000/svg">
      <title>Chart</title>
      <defs><linearGradient id="g" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="red"/></linearGradient></defs>
      <rect class="bar" width="5" height="5" fill="url(#g)" style="stroke:#000;opacity:.5"/>
      <use href="#g"/><text x="1" y="2">தமிழ் &amp; &lt;5&nbsp;ms</text>
      <animate attributeName="opacity" from="0" to="1" dur="2s"/>
    </svg><p>After</p>`;
    const { html, warnings } = run(source);
    for (const part of [
      'viewBox="0 0 10 10"',
      "linearGradient",
      'gradientUnits="userSpaceOnUse"',
      'fill="url(#g)"',
      'class="bar"',
      "stroke:#000;opacity:.5",
      'href="#g"',
      "தமிழ் &amp; &lt;5",
      "<animate",
      "<title>Chart</title>",
      "<p>Before</p>",
      "<p>After</p>",
    ]) {
      expect(html).toContain(part);
    }
    expect(warnings).toEqual([]);
  });

  it("scopes the drawing's own CSS, CDATA included, and drops the <style> element", () => {
    const { html, css } = run(
      '<svg viewBox="0 0 1 1"><style><![CDATA[ .a{fill:red} header{display:none} ]]></style><path class="a" d="M0 0"/></svg>',
    );
    expect(html).not.toContain("<style");
    expect(css).toContain(".gb-article .a");
    expect(css).toContain(".gb-article header");
  });

  it("removes everything that could run code or reach outside", () => {
    const attacks = [
      "<script>alert(1)</script>",
      '<rect onload="alert(1)" onclick="alert(1)"/>',
      "<foreignObject><img src=x onerror=alert(1)></foreignObject>",
      '<a href="javascript:alert(1)"><rect width="1"/></a>',
      '<a xlink:href="&#106;avascript:alert(1)"><text>t</text></a>',
      '<set attributeName="href" to="javascript:alert(1)"/>',
      '<animate attributeName="xlink:href" values="javascript:alert(1)"/>',
      '<animate attributeName="style" to="position:fixed"/>',
      '<image href="https://evil.test/x.png"/>',
      '<use href="data:image/svg+xml,<svg/>"/>',
      '<rect style="position:fixed;top:0;background:url(https://evil.test/a)"/>',
      '<rect fill="url(https://evil.test/a)"/>',
      "<desc><![CDATA[><img src=x onerror=alert(1)>]]></desc>",
      "<title><![CDATA[</title><img src=x onerror=alert(1)>]]></title>",
      "<desc><image src=x onerror=alert(1)></desc>",
      "<text><![CDATA[<img src=x onerror=alert(1)>]]></text>",
      "<style></style><img src=x onerror=alert(1)>",
      "<!-- --!><img src=x onerror=alert(1)> -->",
    ];
    // Only what is inside a tag counts: the same words as visible text are harmless.
    const unsafe =
      /<(script|img|foreignObject|!)|<[^>]*(\son\w+\s*=|javascript:|evil\.test|position:fixed)|CDATA/i;
    for (const attack of attacks) {
      expect(run(`<svg viewBox="0 0 1 1">${attack}</svg>`).html, attack).not.toMatch(unsafe);
    }
  });

  it("says when parts were removed, and keeps shapes inside a link", () => {
    const { html, warnings } = run('<svg><a href="https://x.test"><rect width="1"/></a></svg>');
    expect(html).toContain("<rect");
    expect(html).not.toContain("x.test");
    expect(warnings.join()).toContain("SVG drawing");
  });

  it("keeps several drawings in place and leaves headings readable", () => {
    const { html, toc } = run(
      '<h2><svg width="16" viewBox="0 0 1 1"><path d="M0 0"/></svg> Speed</h2><p>a</p><svg id="two"/>',
    );
    expect(toc).toEqual([{ id: "speed", text: "Speed", level: 2 }]);
    expect(html).not.toContain("gbsvg");
    expect(html.indexOf("<path")).toBeLessThan(html.indexOf('id="two"'));
  });

  it("does not let an unclosed drawing leak anything", () => {
    const { html } = run('<p>a</p><svg><rect onload="x()"><p>b</p>');
    expect(html).toContain("<p>a</p>");
    expect(html).not.toMatch(/onload/);
  });

  it("leaves SVG written as code alone", () => {
    expect(run("<pre><code>&lt;svg onload=1&gt;</code></pre>").html).toContain(
      "&lt;svg onload=1&gt;",
    );
  });
});
