import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { cleanSvg, convertImage } from "../src/admin/server/images.server";
import {
  applyArticleAlt,
  applyDefaultAlt,
  applyNewSize,
  editImages,
  fileStem,
  fillAlts,
  listImages,
  mediaPath,
  removeImage,
  typedAlts,
} from "../src/blog/utils/images";

const url = (path: string) => `https://x.supabase.co/storage/v1/object/public/blog-media/${path}`;
const A = url("g/u/a.webp");
const B = url("g/u/b.webp");
const paths = new Set(["g/u/a.webp"]);

describe("image tags", () => {
  const html = `<!-- <img src="no"> -->\n<p data-x='a>b'>Hi</p>\n<img  src="${A}"\n  alt='Old &amp; new' width="800" height="600"/>\n<IMG SRC=${B}>`;

  it("finds real tags only", () => {
    const found = listImages(html);
    expect(found.map((i) => [mediaPath(i.src), i.alt])).toEqual([
      ["g/u/a.webp", "Old & new"],
      ["g/u/b.webp", null],
    ]);
    expect(mediaPath("https://other.example/x.png")).toBeNull();
  });

  it("changes only the chosen tag", () => {
    const out = editImages(html, (_, i) => (i === 1 ? { alt: 'A "quoted" <one>' } : null));
    expect(out.startsWith(html.slice(0, html.indexOf("<IMG")))).toBe(true);
    expect(listImages(out)[1]!.alt).toBe('A "quoted" <one>');
    expect(listImages(out)[0]!.alt).toBe("Old & new");
    const again = editImages(html, (_, i) => (i === 0 ? { alt: "Next" } : null));
    expect(again).toContain('alt="Next" width="800"');
    expect(again).not.toContain("Old &amp;");
  });

  it("fills only missing or empty alt text", () => {
    const out = fillAlts(html, { "g/u/a.webp": "Library A", "g/u/b.webp": "Library B" });
    expect(listImages(out).map((i) => i.alt)).toEqual(["Old & new", "Library B"]);
    expect(typedAlts(html)).toEqual({ "g/u/a.webp": "Old & new" });
  });

  it("a new library alt leaves the writer's own text alone", () => {
    const source = `<img src="${A}" alt="Mine"><img src="${A}">`;
    const content = `<img src="${A}" alt="Mine" /><img src="${A}" alt="Was" />`;
    const out = applyDefaultAlt(source, content, paths, "Now", "Was");
    expect(listImages(out).map((i) => i.alt)).toEqual(["Mine", "Now"]);
    // Older articles have no source HTML: only the library's text is replaced.
    expect(listImages(applyDefaultAlt("", content, paths, "Now", "Was"))[0]!.alt).toBe("Mine");
  });

  it("sets one article's alt, falling back to the library for visitors", () => {
    const html2 = `<img src="${A}" alt="x"><img src="${B}" alt="keep">`;
    const set = applyArticleAlt(html2, html2, paths, "", "Library");
    expect(listImages(set.source).map((i) => i.alt)).toEqual(["", "keep"]);
    expect(listImages(set.content).map((i) => i.alt)).toEqual(["Library", "keep"]);
  });

  it("removes an image with the figure made for it", () => {
    const page = `<p>a</p><figure><picture><img src="${A}"></picture><figcaption>c</figcaption></figure><figure><img src="${A}"><img src="${B}"></figure>`;
    expect(removeImage(page, 0)).toBe(`<p>a</p><figure><img src="${A}"><img src="${B}"></figure>`);
    expect(removeImage(page, 2)).toContain(`<figure><img src="${A}"></figure>`);
  });

  it("updates sizes only where the old natural size was written", () => {
    const html2 = `<img src="${A}" width="800" height="600"><img src="${A}" width="300" height="200">`;
    const out = applyNewSize(html2, paths, { width: 800, height: 600 }, { width: 10, height: 5 });
    expect(listImages(out).map((i) => i.width)).toEqual(["10", "300"]);
  });

  it("makes safe file names", () => {
    expect(fileStem("My Photo (1).PNG")).toBe("my-photo-1");
    expect(fileStem("../../etc/passwd")).toBe("etc-passwd");
    expect(fileStem("w480.webp")).toBe("w480-image");
    expect(fileStem("cover-w960")).toBe("cover-w960-image");
    expect(fileStem("தமிழ்.png")).toBe("file");
  });
});

const make = (width: number, height: number, channels: 3 | 4 = 3) =>
  sharp({
    create: {
      width,
      height,
      channels,
      background: channels === 4 ? { r: 200, g: 30, b: 30, alpha: 0.4 } : "#c81e1e",
    },
  });

describe("conversion", () => {
  it("turns JPG, PNG, TIFF, AVIF and GIF into WebP", async () => {
    for (const format of ["jpeg", "png", "tiff", "avif", "gif"] as const) {
      const out = await convertImage(await make(640, 360).toFormat(format).toBuffer(), 85);
      expect([out.mime, out.width, out.height, out.originalMime]).toEqual([
        "image/webp",
        640,
        360,
        `image/${format}`,
      ]);
      expect((await sharp(out.main).metadata()).format).toBe("webp");
    }
  });

  it("limits width, never enlarges and makes smaller copies", async () => {
    const big = await convertImage(await make(4000, 2000).jpeg().toBuffer(), 85);
    expect([big.width, big.height]).toEqual([2560, 1280]);
    expect(big.variants.map((v) => v.w)).toEqual([480, 960, 1600]);
    const small = await convertImage(await make(300, 200).jpeg().toBuffer(), 85);
    expect([small.width, small.variants.map((v) => v.w)]).toEqual([300, [300]]);
  });

  it("keeps transparency and applies the camera rotation", async () => {
    const clear = await convertImage(await make(100, 100, 4).png().toBuffer(), 85);
    expect((await sharp(clear.main).metadata()).hasAlpha).toBe(true);
    const turned = await make(200, 100).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const out = await convertImage(turned, 85);
    expect([out.width, out.height]).toEqual([100, 200]);
    expect((await sharp(out.main).metadata()).orientation).toBeUndefined();
  });

  it("keeps GIF animation", async () => {
    const frames = Buffer.alloc(20 * 40 * 3);
    frames.fill(255, 20 * 20 * 3);
    const gif = await sharp(frames, { raw: { width: 20, height: 40, channels: 3, pageHeight: 20 } })
      .gif()
      .toBuffer();
    const out = await convertImage(gif, 85);
    expect((await sharp(out.main, { animated: true }).metadata()).pages).toBe(2);
    expect([out.width, out.height, out.variants.length]).toEqual([20, 20, 0]);
  });

  it("does not save a small WebP a second time", async () => {
    const webp = await make(64, 64).webp({ quality: 40 }).toBuffer();
    expect((await convertImage(webp, 95)).main.equals(webp)).toBe(true);
  });

  it("refuses damaged, wrong and oversized files", async () => {
    await expect(convertImage(Buffer.from("not a picture"), 85)).rejects.toThrow(/read/);
    await expect(convertImage(Buffer.alloc(11 * 1024 * 1024), 85)).rejects.toThrow(/10 MB/);
    const huge = await make(9000, 5000).png().toBuffer();
    await expect(convertImage(huge, 85)).rejects.toThrow(/megapixels|read/);
  });

  it("cleans SVG and keeps the drawing", async () => {
    const dirty = `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY a "x">]><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><script>alert(1)</script><foreignObject><body/></foreignObject><a href="javascript:x"><rect/></a><use href="https://evil.example/x.svg#a"/><use href="#ok"/><style>@import url(https://evil.example/a.css);</style><linearGradient id="g"/><rect fill="url(#g)" onclick="x()" width="10" height="10"/></svg>`;
    const out = (await convertImage(Buffer.from(dirty), 85)).main.toString();
    expect(out).not.toMatch(/script|onload|onclick|foreignObject|evil|DOCTYPE|javascript/i);
    expect(out).toContain('viewBox="0 0 10 10"');
    expect(out).toContain('fill="url(#g)"');
    expect(out).toContain('href="#ok"');
    expect(() => cleanSvg("<html></html>")).toThrow();
  });
});
