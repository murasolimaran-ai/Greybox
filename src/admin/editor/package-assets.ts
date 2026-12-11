/**
 * Matches the files referenced by an uploaded HTML package to the files inside
 * it, using exact relative paths. Pure functions, no browser APIs.
 */
import { DomUtils, parseDocument } from "htmlparser2";

export const LIMITS = { files: 300, totalBytes: 50 * 1024 * 1024, fileBytes: 10 * 1024 * 1024 };

export const MIME_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
  tif: "image/tiff",
  tiff: "image/tiff",
  bmp: "image/bmp",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  pdf: "application/pdf",
};

export const extension = (path: string) => path.split(".").pop()?.toLowerCase() ?? "";
export const baseName = (path: string) => path.split("/").pop() ?? path;

/** Returns a clean relative path, or null for anything unsafe or junk. */
export function safePath(name: string): string | null {
  const path = name.replace(/\\/g, "/").replace(/^\.\//, "");
  const parts = path.split("/");
  if (
    !path ||
    path.endsWith("/") ||
    path.startsWith("/") ||
    /^[a-z]:/i.test(path) ||
    parts.includes("..") ||
    parts[0] === "__MACOSX" ||
    parts.at(-1)!.startsWith(".")
  ) {
    return null;
  }
  return path;
}

/** Resolves a reference found in `from` to a package path. Null if it is not local. */
export function resolveRef(from: string, ref: string): string | null {
  const value = ref.trim();
  if (!value || /^([a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(value)) return null;
  let clean = value.split(/[?#]/)[0]!;
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // Keep a badly encoded path as written.
  }
  const parts = clean.startsWith("/") ? [] : from.split("/").slice(0, -1);
  for (const part of clean.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (!parts.length) return null;
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts.length ? parts.join("/") : null;
}

const CSS_URL = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;

type Replace = (ref: string, from: string, kind: "asset" | "link" | "stylesheet") => string | null;

export function rewriteCss(css: string, from: string, replace: Replace): string {
  return css.replace(CSS_URL, (match, _quote, ref: string) => {
    const next = replace(ref, from, "asset");
    return next === null ? match : `url("${next}")`;
  });
}

type Node = ReturnType<typeof parseDocument>["children"][number];

/** Walks the document and lets `replace` change each file reference. */
export function rewriteHtml(html: string, from: string, replace: Replace): string {
  const document = parseDocument(html);
  const set = (
    attribs: Record<string, string>,
    key: string,
    kind: "asset" | "link" | "stylesheet",
  ) => {
    const next = replace(attribs[key]!, from, kind);
    if (next !== null) attribs[key] = next;
  };
  const visit = (node: Node) => {
    if ("attribs" in node) {
      const { name, attribs } = node;
      if (attribs["src"]) set(attribs, "src", "asset");
      if (attribs["poster"]) set(attribs, "poster", "asset");
      if (attribs["srcset"]) {
        attribs["srcset"] = attribs["srcset"]
          .split(",")
          .map((entry) => {
            const [url = "", ...rest] = entry.trim().split(/\s+/);
            return [replace(url, from, "asset") ?? url, ...rest].join(" ");
          })
          .join(", ");
      }
      if (name === "a" && attribs["href"]) set(attribs, "href", "link");
      if (name === "link" && attribs["href"] && /stylesheet/i.test(attribs["rel"] ?? "")) {
        set(attribs, "href", "stylesheet");
      }
      if (attribs["style"]) attribs["style"] = rewriteCss(attribs["style"], from, replace);
      if (name === "style") {
        for (const child of node.children) {
          if (child.type === "text") child.data = rewriteCss(child.data, from, replace);
        }
      }
    }
    if ("children" in node) (node.children as Node[]).forEach(visit);
  };
  (document.children as Node[]).forEach(visit);
  return DomUtils.getInnerHTML(document);
}

export type Reference = {
  /** Resolved package path the HTML or CSS asked for. */
  path: string;
  /** Where it was referenced from. */
  from: string;
  /** Package file matched by exact path, or null when missing. */
  match: string | null;
};

export type Analysis = {
  references: Reference[];
  stylesheets: string[];
  duplicates: { name: string; paths: string[] }[];
};

export function analyzePackage(
  htmlPath: string,
  html: string,
  files: string[],
  readText: (path: string) => string,
): Analysis {
  const known = new Set(files);
  const references = new Map<string, Reference>();
  const stylesheets: string[] = [];

  const collect: Replace = (ref, from, kind) => {
    const path = resolveRef(from, ref);
    // Ordinary page links are only assets when the file is in the package.
    if (!path || (kind === "link" && !known.has(path))) return null;
    if (kind === "stylesheet") {
      if (known.has(path) && !stylesheets.includes(path)) stylesheets.push(path);
      if (known.has(path)) return null;
    }
    references.set(path, { path, from, match: known.has(path) ? path : null });
    return null;
  };

  rewriteHtml(html, htmlPath, collect);
  // CSS files not linked from the HTML are still part of the article styles.
  for (const file of files) {
    if (extension(file) === "css" && !stylesheets.includes(file)) stylesheets.push(file);
  }
  for (const sheet of stylesheets) rewriteCss(readText(sheet), sheet, collect);

  const byName = new Map<string, string[]>();
  for (const file of files) {
    byName.set(baseName(file), [...(byName.get(baseName(file)) ?? []), file]);
  }
  return {
    references: [...references.values()],
    stylesheets,
    duplicates: [...byName]
      .filter(([, paths]) => paths.length > 1)
      .map(([name, paths]) => ({ name, paths })),
  };
}

/** Applies the final path-to-URL mapping to the HTML and its stylesheets. */
export function applyMapping(
  htmlPath: string,
  html: string,
  stylesheets: string[],
  readText: (path: string) => string,
  urls: Map<string, string>,
): { html: string; css: string } {
  const replace: Replace = (ref, from) => {
    const path = resolveRef(from, ref);
    return path ? (urls.get(path) ?? null) : null;
  };
  // Only the body is article content; <head> styles are kept.
  const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html;
  const headStyles = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? "";
  const styles = [...headStyles.matchAll(/<style[^>]*>[\s\S]*?<\/style>/gi)].map((m) => m[0]);
  return {
    html: rewriteHtml([...styles, body].join("\n"), htmlPath, replace).trim(),
    css: stylesheets.map((sheet) => rewriteCss(readText(sheet), sheet, replace)).join("\n"),
  };
}
