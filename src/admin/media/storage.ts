/** Browser uploads go straight to Supabase Storage under the admin's own session. */
import { createBrowserClient } from "@supabase/ssr";

import { callAdmin } from "@/admin/components/api";
import { extension, LIMITS, MIME_TYPES } from "@/admin/editor/package-assets";
import { processImage, replaceAsset, type Uploaded } from "@/admin/server/media.functions";
import { SUPABASE_KEY, SUPABASE_URL } from "@/blog/config/env";
import type { Asset } from "@/blog/types";

export const browserClient = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY);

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

const size = (bytes: number) =>
  bytes < 1_048_576 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1_048_576).toFixed(1)} MB`;

/** "photo.png: 2.1 MB → 340 KB (84% smaller)", or "" when nothing was converted. */
export function savingText(name: string, asset: Uploaded) {
  const { originalBytes: from, bytes: to } = asset;
  if (!from || !to) return "";
  const percent = Math.round((1 - to / from) * 100);
  const result = percent > 0 ? `${percent}% smaller` : "it was already small";
  return `${name}: ${size(from)} → ${size(to)} (${result})`;
}

/** The server's image library cannot read BMP, so the browser makes it a PNG. */
async function fromBitmap(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  const png = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!png) throw new Error("This BMP file could not be read.");
  return png;
}

/** Pictures go to a private waiting area, and the server turns them into WebP. */
async function uploadPicture(file: Blob, name: string, postId: string | null) {
  let ext = extension(name);
  let body = file;
  if (ext === "bmp") {
    body = await fromBitmap(file);
    ext = "png";
  }
  if (body.size > LIMITS.fileBytes) throw new Error(`${name} is larger than 10 MB`);
  const holding = `incoming/${crypto.randomUUID()}.${ext}`;
  await put("blog-assets", holding, body, MIME_TYPES[ext]!);
  return processImage({ data: { holding, name, postId } });
}

export async function uploadMedia(
  file: Blob,
  name: string,
  postId: string | null = null,
): Promise<Uploaded> {
  if (/^hei[cf]$/.test(extension(name))) {
    throw new Error(`${name}: HEIC (iPhone) photos are not supported. Save it as JPG first.`);
  }
  const type = MIME_TYPES[extension(name)];
  if (!type) throw new Error(`${name}: this file type is not supported`);
  if (file.size > LIMITS.fileBytes) throw new Error(`${name} is larger than 10 MB`);
  if (type.startsWith("image/")) return uploadPicture(file, name, postId);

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

  return callAdmin<Asset>("admin_save_asset", {
    p: { postId, path, mime: type, sizeBytes: file.size, filename: name, contentHash },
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
  await replaceAsset({ data: { oldId: id, newId: asset.id } });
}

export async function deleteMedia(id: string) {
  const paths = await callAdmin<string[]>("admin_delete_asset", { p_id: id });
  if (paths.length) await browserClient().storage.from("blog-media").remove(paths);
}
