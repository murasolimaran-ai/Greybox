/**
 * Finds and edits <img> tags in article HTML. Only the tag being changed is
 * rewritten; every other character stays as the writer left it.
 */
import { Parser } from "htmlparser2";

export type ImageTag = {
  start: number;
  end: number;
  src: string;
  /** null when the tag has no alt attribute at all. */
  alt: string | null;
  width: string | null;
  height: string | null;
};

type Range = { name: string; start: number; end: number };

function scan(html: string) {
  const images: ImageTag[] = [];
  const blocks: Range[] = [];
  const open: { name: string; start: number }[] = [];
  const parser = new Parser({
    onopentag(name, attribs) {
      if (name === "img") {
        images.push({
          start: parser.startIndex,
          end: parser.endIndex + 1,
          src: attribs["src"] ?? "",
          alt: attribs["alt"] ?? null,
          width: attribs["width"] ?? null,
          height: attribs["height"] ?? null,
        });
      }
      if (name === "figure" || name === "picture" || name === "video") {
        open.push({ name, start: parser.startIndex });
      }
    },
    onclosetag(name) {
      const at = open.map((o) => o.name).lastIndexOf(name);
      if (at >= 0) blocks.push({ ...open.splice(at, 1)[0]!, end: parser.endIndex + 1 });
    },
  });
  parser.end(html);
  return { images, blocks };
}

export const listImages = (html: string) => scan(html).images;

const MARKER = "/storage/v1/object/public/blog-media/";

/** The library path an image address points to, or null for an outside image. */
export function mediaPath(src: string): string | null {
  const at = src.indexOf(MARKER);
  if (at < 0) return null;
  const path = src.slice(at + MARKER.length).split(/[?#]/)[0]!;
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function setAttribute(tag: string, name: string, value: string) {
  const attribute = /([^\s"'<>/=]+)(\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g;
  attribute.lastIndex = 4; // past "<img"
  for (let found = attribute.exec(tag); found; found = attribute.exec(tag)) {
    if (found[1]!.toLowerCase() !== name) continue;
    return `${tag.slice(0, found.index)}${name}="${escape(value)}"${tag.slice(attribute.lastIndex)}`;
  }
  return `${tag.slice(0, 4)} ${name}="${escape(value)}"${tag.slice(4)}`;
}

export type ImageChange = { alt?: string; width?: string; height?: string };

/** Applies the change `decide` returns for each image; null leaves it alone. */
export function editImages(
  html: string,
  decide: (image: ImageTag, index: number) => ImageChange | null,
) {
  let out = html;
  // From the end, so earlier positions stay correct.
  for (const [i, image] of [...listImages(html).entries()].reverse()) {
    const change = decide(image, i);
    if (!change) continue;
    let tag = out.slice(image.start, image.end);
    for (const [name, value] of Object.entries(change)) tag = setAttribute(tag, name, value);
    out = out.slice(0, image.start) + tag + out.slice(image.end);
  }
  return out;
}

/** Removes one image, with the figure or picture that exists only for it. */
export function removeImage(html: string, index: number) {
  const { images, blocks } = scan(html);
  const image = images[index];
  if (!image) return html;
  let cut: { start: number; end: number } = image;
  const around = blocks
    .filter((b) => b.name !== "video" && b.start < image.start && b.end >= image.end)
    .sort((a, b) => b.start - a.start);
  for (const block of around) {
    const others =
      images.some((o) => o !== image && o.start > block.start && o.end <= block.end) ||
      blocks.some((o) => o.name === "video" && o.start > block.start && o.end <= block.end);
    if (others) break;
    cut = block;
  }
  return html.slice(0, cut.start) + html.slice(cut.end);
}

/** Gives images without alt text the one from the Media Library. */
export const fillAlts = (html: string, alts: Record<string, string>) =>
  editImages(html, (image) => {
    const alt = alts[mediaPath(image.src) ?? ""];
    return !image.alt && alt ? { alt } : null;
  });

const uses = (paths: Set<string>) => (image: ImageTag) => paths.has(mediaPath(image.src) ?? "");

/** Alt text the writer typed, keyed by library path. */
export const typedAlts = (html: string) =>
  Object.fromEntries(
    listImages(html).flatMap((image) => {
      const path = mediaPath(image.src);
      return path && image.alt?.trim() ? [[path, image.alt] as const] : [];
    }),
  );

/** The alt text the writer gave this file in one article ("" when none). */
export const altsFor = (html: string, paths: Set<string>) =>
  listImages(html)
    .filter(uses(paths))
    .map((image) => image.alt ?? "");

/**
 * The library's default alt changed: update the published-style HTML, but only
 * where the writer gave no alt text of their own.
 */
export function applyDefaultAlt(
  source: string,
  content: string,
  paths: Set<string>,
  next: string,
  previous: string,
) {
  const mine = uses(paths);
  const written = listImages(source).filter(mine);
  const aligned = written.length === listImages(content).filter(mine).length;
  let k = listImages(content).filter(mine).length;
  return editImages(content, (image) => {
    if (!mine(image)) return null;
    k -= 1; // editImages walks backwards
    const free = aligned ? !written[k]!.alt : !image.alt || image.alt === previous;
    return free ? { alt: next } : null;
  });
}

/** Sets this article's own alt text for one file, in both copies. */
export function applyArticleAlt(
  source: string,
  content: string,
  paths: Set<string>,
  alt: string,
  fallback: string,
) {
  const mine = uses(paths);
  return {
    source: editImages(source, (image) => (mine(image) ? { alt } : null)),
    content: editImages(content, (image) => (mine(image) ? { alt: alt || fallback } : null)),
  };
}

type Size = { width: number | null; height: number | null };

/** A replaced file changes size: fix tags that stated the old natural size. */
export function applyNewSize(html: string, paths: Set<string>, from: Size, to: Size) {
  if (!from.width || !from.height || !to.width || !to.height) return html;
  return editImages(html, (image) =>
    uses(paths)(image) && image.width === `${from.width}` && image.height === `${from.height}`
      ? { width: `${to.width}`, height: `${to.height}` }
      : null,
  );
}

/** A readable, safe file name without its extension. */
export function fileStem(name: string) {
  const stem = name
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/, "");
  if (!stem) return "file";
  // Resized copies are called name-w480.webp, so a file may not look like one.
  return /(^|-)w\d+$/.test(stem) ? `${stem}-image` : stem;
}
