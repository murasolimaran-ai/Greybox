import sanitizeHtml from "sanitize-html";

import type { TocItem } from "@/blog/types";
import { slugify } from "@/blog/utils/slug";
import { DRAWING_TOKEN, takeOutSvg } from "./inline-svg";
import { scopeCss } from "./scope-css";

const TAGS = [
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "div",
  "span",
  "section",
  "article",
  "aside",
  "header",
  "footer",
  "main",
  "nav",
  "br",
  "hr",
  "a",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "ins",
  "mark",
  "small",
  "sub",
  "sup",
  "abbr",
  "cite",
  "q",
  "blockquote",
  "pre",
  "code",
  "kbd",
  "samp",
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",
  "table",
  "caption",
  "colgroup",
  "col",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "figure",
  "figcaption",
  "img",
  "picture",
  "source",
  "video",
  "audio",
  "details",
  "summary",
  "time",
];

// Visual properties only; nothing that can lift content out of the article.
const SAFE_STYLES = [
  "color",
  "background",
  "background-color",
  "font",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "text-align",
  "text-decoration",
  "text-transform",
  "white-space",
  "vertical-align",
  "list-style",
  "list-style-type",
  "margin",
  "margin-top",
  "margin-bottom",
  "margin-left",
  "margin-right",
  "padding",
  "padding-top",
  "padding-bottom",
  "padding-left",
  "padding-right",
  "border",
  "border-top",
  "border-bottom",
  "border-left",
  "border-right",
  "border-radius",
  "border-color",
  "border-collapse",
  "width",
  "height",
  "max-width",
  "min-width",
  "max-height",
  "display",
  "flex",
  "flex-direction",
  "flex-wrap",
  "justify-content",
  "align-items",
  "gap",
  "grid-template-columns",
  "float",
  "clear",
  "object-fit",
  "aspect-ratio",
  "opacity",
  "box-shadow",
  "overflow",
  "overflow-x",
];
const safeValue = /^(?!.*(url\s*\(|expression|javascript:)).*$/is;

const isRelativeFile = (src: string) => !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(src);

const options: sanitizeHtml.IOptions = {
  allowedTags: TAGS,
  nonTextTags: [
    "script",
    "style",
    "textarea",
    "option",
    "title",
    "noscript",
    "template",
    "iframe",
    "object",
    "svg",
    "math",
  ],
  allowedAttributes: {
    "*": ["class", "id", "style", "title", "lang", "dir", "data-missing"],
    a: ["href", "target", "rel", "name"],
    img: ["src", "srcset", "sizes", "alt", "width", "height", "loading", "decoding"],
    source: ["src", "srcset", "sizes", "type", "media"],
    video: ["src", "poster", "controls", "width", "height", "preload", "playsinline"],
    audio: ["src", "controls", "preload"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
    col: ["span"],
    ol: ["start", "type"],
    time: ["datetime"],
    details: ["open"],
  },
  allowedSchemes: ["https", "http", "mailto", "tel"],
  allowedSchemesByTag: {
    img: ["https", "http"],
    source: ["https", "http"],
    video: ["https", "http"],
    audio: ["https", "http"],
  },
  allowProtocolRelative: false,
  allowedStyles: { "*": Object.fromEntries(SAFE_STYLES.map((p) => [p, [safeValue]])) },
  transformTags: {
    h1: "h2",
    a: (tagName, attribs) => ({
      tagName,
      attribs:
        attribs["target"] === "_blank" ? { ...attribs, rel: "noopener noreferrer" } : attribs,
    }),
    img: (tagName, attribs) => {
      const next: Record<string, string> = { loading: "lazy", decoding: "async", ...attribs };
      next["alt"] ??= "";
      // A path that was never uploaded: flag it instead of showing a broken image.
      if (next["src"] && isRelativeFile(next["src"])) {
        next["data-missing"] = next["src"];
        delete next["src"];
      }
      return { tagName, attribs: next };
    },
  },
};

const decode = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

function addHeadingIds(html: string) {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const out = html.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/g,
    (match, level: string, attrs: string, inner: string) => {
      const text = decode(inner.replace(/<[^>]*>/g, "").replace(DRAWING_TOKEN, "")).trim();
      if (!text) return match;
      const existing = /\sid="([^"]*)"/.exec(attrs)?.[1];
      const base = slugify(existing || text) || "section";
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      toc.push({ id, text, level: Number(level) });
      return `<h${level}${attrs.replace(/\sid="[^"]*"/, "")} id="${id}">${inner}</h${level}>`;
    },
  );
  return { html: out, toc };
}

const BLOCKED: [RegExp, string][] = [
  [/<script\b/i, "Scripts were removed"],
  [/<[^>]+\son[a-z]+\s*=/i, "Event handlers were removed"],
  [/javascript:/i, "javascript: links were removed"],
  [/<(iframe|object|embed)\b/i, "Embedded frames were removed"],
  [/<(form|input|button|select)\b/i, "Form controls were removed"],
];

export type Processed = {
  html: string;
  css: string;
  toc: TocItem[];
  readingMinutes: number;
  warnings: string[];
};

/** Turns uploaded HTML and CSS into the safe version that visitors receive. */
export function processArticle(sourceHtml: string, sourceCss: string): Processed {
  const inlineCss = [...sourceHtml.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) =>
    // Drawing programs wrap SVG styles in CDATA, which is not CSS.
    m[1]!.replace(/<!\[CDATA\[|\]\]>/g, ""),
  );
  const { css, error } = scopeCss([...inlineCss, sourceCss].join("\n"));
  const drawings = takeOutSvg(sourceHtml);
  const { html, toc } = addHeadingIds(sanitizeHtml(drawings.html, options).trim());

  const words = html
    .replace(/<[^>]*>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const warnings = BLOCKED.filter(([pattern]) => pattern.test(sourceHtml)).map(([, text]) => text);
  if (drawings.removed) {
    warnings.push(
      "Parts of an SVG drawing were removed (scripts, links, web content or outside files)",
    );
  }
  if (error) warnings.push("The CSS has a syntax error and was left out");
  const missing = html.match(/data-missing=/g)?.length ?? 0;
  if (missing) warnings.push(`${missing} image(s) point to files that were not uploaded`);

  return {
    html: drawings.putBack(html),
    css,
    toc,
    readingMinutes: Math.max(1, Math.round(words / 200)),
    warnings,
  };
}
