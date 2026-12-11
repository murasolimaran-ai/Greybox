/** Browser uploads go straight to Supabase Storage under the admin's own session. */
import { createBrowserClient } from "@supabase/ssr";

import { callAdmin } from "@/admin/components/api";
import { extension, LIMITS, MIME_TYPES } from "@/admin/editor/package-assets";
import { SUPABASE_KEY, SUPABASE_URL } from "@/blog/config/env";
import type { Asset } from "@/blog/types";

export const browserClient = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY);

const WIDTHS = [480, 960, 1600];
const RASTER = new Set(["image/jpeg", "image/png", "image/webp"]);

const safeName = (name: string) => {
  const ext = extension(name);
  const stem = name.slice(0, name.length - ext.length - 1).toLowerCase();
  return `${
    stem
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "file"
  }.${ext}`;
};

async function put(bucket: string, path: string, body: Blob, type: string) {
  const { error } = await browserClient()
    .storage.from(bucket)
    .upload(path, body, { contentType: type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`Upload failed: ${error.message}`);
}

/** WebP copies at smaller widths, so phones do not download the original. */
async function resize(file: Blob, folder: string) {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  const widths = [...new Set(WIDTHS.map((w) => Math.min(w, bitmap.width)))];
  const variants: { w: number; path: string }[] = [];
  for (const w of widths) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = Math.round((bitmap.height * w) / bitmap.width);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.82));
    if (blob?.type !== "image/webp") break;
    const path = `${folder}/w${w}.webp`;
    await put("blog-media", path, blob, "image/webp");
    variants.push({ w, path });
  }
  bitmap.close();
  return { ...size, variants };
}

export async function uploadMedia(file: Blob, name: string, postId: string | null = null) {
  const type = MIME_TYPES[extension(name)];
  if (!type) throw new Error(`${name}: this file type is not supported`);
  if (file.size > LIMITS.fileBytes) throw new Error(`${name} is larger than 10 MB`);

  // The same file again returns the stored copy instead of a second upload.
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  const contentHash = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const existing = await callAdmin<Asset | null>("admin_find_asset", { p_hash: contentHash });
  if (existing) return existing;

  const folder = `${postId ?? "library"}/${crypto.randomUUID()}`;
  const path = `${folder}/${safeName(name)}`;
  await put("blog-media", path, file, type);

  let image: { width?: number; height?: number; variants?: { w: number; path: string }[] } = {};
  if (RASTER.has(type)) image = await resize(file, folder);

  return callAdmin<Asset>("admin_save_asset", {
    p: { postId, path, mime: type, sizeBytes: file.size, filename: name, contentHash, ...image },
  });
}

/** Keeps the original HTML or ZIP in the private bucket. */
export async function keepOriginal(file: File) {
  const ext = extension(file.name);
  const type = ext === "zip" ? "application/zip" : ext === "css" ? "text/css" : "text/html";
  const path = `originals/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safeName(file.name)}`;
  await put("blog-assets", path, file, type);
  return path;
}

/** Puts the new file everywhere the old one was used, then removes the old one. */
export async function replaceMedia(id: string, file: File) {
  const asset = await uploadMedia(file, file.name);
  if (asset.id === id) throw new Error("That is the same file.");
  const paths = await callAdmin<string[]>("admin_replace_asset", { p_old: id, p_new: asset.id });
  if (paths.length) await browserClient().storage.from("blog-media").remove(paths);
}

export async function deleteMedia(id: string) {
  const paths = await callAdmin<string[]>("admin_delete_asset", { p_id: id });
  if (paths.length) await browserClient().storage.from("blog-media").remove(paths);
}
