/**
 * SVG drawings written inside article HTML. Each one is taken out before the rest
 * of the article is cleaned, cleaned on its own, and put back. Server only.
 */
import { parseDocument } from "htmlparser2";
import postcss from "postcss";

import { SVG_TAGS, unsafeCss } from "@/admin/server/images.server";

type Node = ReturnType<typeof parseDocument>["children"][number];
type Element = Extract<Node, { attribs: Record<string, string> }>;

const lower = (names: Iterable<string>) => new Set([...names].map((n) => n.toLowerCase()));
const ANIMATIONS = lower(["animate", "animateTransform", "animateMotion", "mpath", "set"]);
// <style> is left out here: its rules go through the article's own CSS scoping.
const ALLOWED = lower([...SVG_TAGS, ...ANIMATIONS]);
ALLOWED.delete("style");
// These two switch the browser back to HTML inside a drawing, so they get text only.
const TEXT_ONLY = new Set(["title", "desc"]);
// Editor bookkeeping that nobody would miss.
const SILENT = new Set(["style", "metadata"]);

const NAME = /^[a-z_][\w.:-]*$/i;

const escapeText = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeValue = (value: string) => escapeText(value).replace(/"/g, "&quot;");

/** The declarations of a style="" attribute that cannot leave the drawing. */
function cleanStyle(value: string) {
  try {
    const root = postcss.parse(value);
    return root.nodes
      .flatMap((node) => {
        if (node.type !== "decl") return [];
        const prop = node.prop.toLowerCase();
        if (prop === "behavior" || prop === "-moz-binding") return [];
        if (prop === "position" && /fixed|sticky/i.test(node.value)) return [];
        if (unsafeCss(node.value)) return [];
        return [`${node.prop}:${node.value}${node.important ? " !important" : ""}`];
      })
      .join(";");
  } catch {
    return "";
  }
}

function safeAttribute(name: string, value: string) {
  const key = name.toLowerCase();
  if (!NAME.test(name) || key.startsWith("on")) return false;
  if (/javascript:/i.test(value.replace(/[\s\p{Cc}]/gu, ""))) return false;
  if (key === "href" || key.endsWith(":href")) {
    return /^(#|data:image\/(png|jpe?g|webp|gif);)/i.test(value.trim());
  }
  // Presentation attributes are read as CSS, escapes included.
  return !(/url\(|@import|\\.*\(/i.test(value) && unsafeCss(value));
}

const textOf = (node: Node): string =>
  node.type === "text" ? node.data : "children" in node ? node.children.map(textOf).join("") : "";

function write(node: Node, removed: () => void): string {
  if (node.type === "text") return escapeText(node.data);
  // CDATA would be read differently inside HTML, so it becomes ordinary text.
  if (node.type === "cdata") return escapeText(textOf(node));
  if (!("attribs" in node)) return ""; // comments, doctype, instructions

  const element = node as Element;
  const name = element.name;
  const key = name.toLowerCase();
  const inside = () => (element.children as Node[]).map((child) => write(child, removed)).join("");
  // A link keeps its shapes and loses the link.
  if (key === "a") {
    removed();
    return inside();
  }
  const target = element.attribs["attributeName"] ?? element.attribs["attributename"] ?? "";
  if (!ALLOWED.has(key) || (ANIMATIONS.has(key) && /href$|^on|^style$|^class$/i.test(target))) {
    if (!SILENT.has(key) && !key.includes(":")) removed();
    return "";
  }

  let attributes = "";
  for (const [attribute, raw] of Object.entries(element.attribs)) {
    const isStyle = attribute.toLowerCase() === "style";
    const value = isStyle ? cleanStyle(raw) : raw;
    if (isStyle ? !value && raw.trim() : !safeAttribute(attribute, value)) {
      removed();
      continue;
    }
    attributes += ` ${attribute}="${escapeValue(value)}"`;
  }
  const body = TEXT_ONLY.has(key) ? escapeText(textOf(element)) : inside();
  return `<${name}${attributes}>${body}</${name}>`;
}

function clean(source: string) {
  const document = parseDocument(source, {
    lowerCaseTags: false,
    lowerCaseAttributeNames: false,
    recognizeSelfClosing: true,
    recognizeCDATA: true,
  });
  let removed = false;
  const root = document.children.find(
    (node) => "name" in node && node.name.toLowerCase() === "svg",
  );
  const svg = root ? write(root, () => (removed = true)) : "";
  return { svg, removed };
}

/** Where each outermost drawing starts and ends in the source. */
function findDrawings(source: string) {
  const found: [number, number][] = [];
  const walk = (nodes: Node[]) => {
    for (const node of nodes) {
      if ("name" in node && node.name === "svg") {
        const end = node.endIndex! + 1;
        // An unclosed drawing would swallow the rest of the article.
        if (/(<\/svg\s*>|\/>)$/i.test(source.slice(node.startIndex!, end))) {
          found.push([node.startIndex!, end]);
          continue;
        }
      }
      if ("children" in node) walk(node.children as Node[]);
    }
  };
  walk(
    parseDocument(source, {
      recognizeSelfClosing: true,
      withStartIndices: true,
      withEndIndices: true,
    }).children,
  );
  return found;
}

export const DRAWING_TOKEN = /gbsvg-[0-9a-f]{32}-\d+-end/g;

export function takeOutSvg(source: string) {
  const id = crypto.randomUUID().replace(/-/g, "");
  const drawings: [token: string, svg: string][] = [];
  let removed = false;
  let html = "";
  let from = 0;
  for (const [start, end] of findDrawings(source)) {
    const result = clean(source.slice(start, end));
    removed ||= result.removed;
    const token = `gbsvg-${id}-${drawings.length}-end`;
    drawings.push([token, result.svg]);
    html += source.slice(from, start) + token;
    from = end;
  }
  html += source.slice(from);
  return {
    html,
    removed,
    putBack: (cleaned: string) =>
      drawings.reduce((out, [token, svg]) => out.split(token).join(svg), cleaned),
  };
}
