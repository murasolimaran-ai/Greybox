/** Turns an uploaded picture into the WebP files that are stored. Server only. */
import { DomUtils, parseDocument } from "htmlparser2";

export const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
const MAX_ANIMATION_PIXELS = 120_000_000;
const MAX_WIDTH = 2560;
const WEBP_LIMIT = 16383;
const WIDTHS = [480, 960, 1600];

export type Converted = {
  main: Buffer;
  ext: "webp" | "svg";
  mime: "image/webp" | "image/svg+xml";
  originalMime: string;
  width: number | null;
  height: number | null;
  variants: { w: number; data: Buffer }[];
};

const HEIC_MESSAGE =
  "HEIC (iPhone) photos are not supported. Save the photo as JPG first, or set the iPhone camera to 'Most Compatible'.";

// Drawing elements only: no scripts, no embedded web pages, no animation of links.
export const SVG_TAGS = new Set(
  (
    "svg g path rect circle ellipse line polyline polygon text tspan textPath defs " +
    "linearGradient radialGradient stop clipPath mask pattern symbol use title desc marker " +
    "filter feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix " +
    "feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB " +
    "feFuncG feFuncR feGaussianBlur feMerge feMergeNode feMorphology feOffset fePointLight " +
    "feSpecularLighting feSpotLight feTile feTurbulence image style switch view"
  ).split(" "),
);

export const unsafeCss = (css: string) =>
  /@import|expression|javascript:|url\(\s*(?!['"]?#)|\\/i.test(css);

type Node = ReturnType<typeof parseDocument>["children"][number];

export function cleanSvg(source: string) {
  const document = parseDocument(source, { xmlMode: true });
  const keep = (nodes: Node[]): Node[] =>
    nodes.filter((node) => {
      if (node.type === "text" || node.type === "cdata") return true;
      if (!("attribs" in node)) return false; // comments, doctype, instructions
      if (!SVG_TAGS.has(node.name)) return false;
      for (const [name, value] of Object.entries(node.attribs)) {
        const lower = name.toLowerCase();
        const link = lower === "href" || lower.endsWith(":href");
        if (
          lower.startsWith("on") ||
          (link && !/^(#|data:image\/(png|jpe?g|webp|gif);)/i.test(value.trim())) ||
          /javascript:/i.test(value.replace(/\s/g, "")) ||
          (!link && /url\(|@import/i.test(value) && unsafeCss(value))
        ) {
          delete node.attribs[name];
        }
      }
      if (node.name === "style" && unsafeCss(DomUtils.textContent(node))) return false;
      node.children = keep(node.children as Node[]) as typeof node.children;
      return true;
    });
  const root = keep(document.children as Node[]).find((n) => "name" in n && n.name === "svg");
  if (!root) throw new Error("This SVG file could not be read.");
  return DomUtils.getOuterHTML(root, { xmlMode: true });
}

const looksLikeSvg = (data: Buffer) => {
  const head = data.subarray(0, 4096).toString("utf8").trimStart();
  return head.startsWith("<") && /<svg[\s>]/i.test(head);
};

/** Reads the real contents; the file name is never trusted. */
export async function convertImage(data: Buffer, quality: number): Promise<Converted> {
  if (data.length > MAX_BYTES) throw new Error("The image is larger than 10 MB.");
  if (looksLikeSvg(data)) {
    return {
      main: Buffer.from(cleanSvg(data.toString("utf8")), "utf8"),
      ext: "svg",
      mime: "image/svg+xml",
      originalMime: "image/svg+xml",
      width: null,
      height: null,
      variants: [],
    };
  }

  const { default: sharp } = await import("sharp");
  const read = () => sharp(data, { animated: true, limitInputPixels: MAX_ANIMATION_PIXELS });
  let meta;
  try {
    meta = await read().metadata();
  } catch {
    throw new Error("This file is not a picture that can be read, or it is damaged.");
  }
  if (meta.format === "heif" && meta.compression !== "av1") throw new Error(HEIC_MESSAGE);
  const format = meta.format === "heif" ? "avif" : meta.format;
  if (!["jpeg", "png", "webp", "gif", "tiff", "avif"].includes(format)) {
    throw new Error("This picture type is not supported.");
  }
  const pages = meta.pages ?? 1;
  const animated = pages > 1 && (format === "gif" || format === "webp");
  const frameHeight = meta.pageHeight ?? meta.height;
  if (!meta.width || !frameHeight) throw new Error("This picture has no size.");
  if (meta.width * frameHeight > MAX_PIXELS) {
    throw new Error("The picture is larger than 40 megapixels. Make it smaller first.");
  }

  // Multi-page TIFF files keep their first page only.
  const source = () => (animated ? read() : sharp(data, { limitInputPixels: MAX_PIXELS }).rotate());
  const resized = () =>
    source().resize({
      width: MAX_WIDTH,
      height: WEBP_LIMIT,
      fit: "inside",
      withoutEnlargement: true,
    });

  let out;
  try {
    out = await resized().webp({ quality }).toBuffer({ resolveWithObject: true });
    // Flat graphics are often smaller, and exact, without loss.
    if (format === "png" && out.data.length >= data.length) {
      const exact = await resized().webp({ lossless: true }).toBuffer({ resolveWithObject: true });
      if (exact.data.length < out.data.length) out = exact;
    }
  } catch {
    throw new Error("The picture could not be converted. It may be damaged.");
  }

  const width = out.info.width;
  const height = animated ? (out.info.pageHeight ?? out.info.height) : out.info.height;
  // A small, clean WebP would only lose quality by being saved again.
  const keep =
    format === "webp" &&
    width === meta.width &&
    !meta.exif &&
    !meta.orientation &&
    out.data.length >= data.length;
  const main = keep ? data : out.data;

  const variants: Converted["variants"] = [];
  if (!animated) {
    for (const w of new Set(WIDTHS.map((limit) => Math.min(limit, width)))) {
      variants.push({
        w,
        data: await sharp(main).resize({ width: w }).webp({ quality }).toBuffer(),
      });
    }
  }
  return {
    main,
    ext: "webp",
    mime: "image/webp",
    originalMime: `image/${format}`,
    width,
    height,
    variants,
  };
}
