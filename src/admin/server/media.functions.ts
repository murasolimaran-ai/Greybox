/** Image work that needs the server: conversion, renaming and alt text. */
import { createHash, randomUUID } from "node:crypto";

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { sessionClient } from "@/blog/server/supabase.server";
import type { Asset, Language } from "@/blog/types";
import {
  altsFor,
  applyArticleAlt,
  applyDefaultAlt,
  applyNewSize,
  fileStem,
  typedAlts,
} from "@/blog/utils/images";
import { convertImage } from "./images.server";
import { runAdmin } from "./run.server";

const id = z.string().uuid();

const rpc = async <T>(fn: string, args: Record<string, unknown> = {}) =>
  JSON.parse(await runAdmin(fn, args)) as T;

async function requireAdmin() {
  if (!(await rpc<unknown>("admin_me"))) throw new Error("Please log in again.");
}

type StoredAsset = Asset & {
  mime: string;
  filename: string;
  variants: { w: number; path: string }[];
};

type Revision = {
  revisionId: string;
  translationId: string;
  language: Language;
  title: string;
  status: string;
  live: boolean;
  draft: boolean;
  sourceHtml: string;
  contentHtml: string;
  stamp: string;
};

const pathsOf = (asset: StoredAsset) => new Set([asset.path, ...asset.variants.map((v) => v.path)]);

async function loadAsset(assetId: string) {
  const asset = await rpc<StoredAsset | null>("admin_asset", { p_id: assetId });
  if (!asset) throw new Error("That file no longer exists.");
  return asset;
}

/** Rewrites the article versions that really change. */
async function saveRevisions(
  revisions: Revision[],
  change: (r: Revision) => { source: string; content: string },
) {
  const changed = revisions.flatMap((r) => {
    const next = change(r);
    return next.source === r.sourceHtml && next.content === r.contentHtml
      ? []
      : [
          {
            revisionId: r.revisionId,
            stamp: r.stamp,
            sourceHtml: next.source,
            contentHtml: next.content,
          },
        ];
  });
  if (changed.length) await rpc("admin_apply_revision_html", { p: changed });
}

export type Uploaded = Asset & {
  /** Sizes before and after, when a picture was converted just now. */
  originalBytes?: number;
  bytes?: number;
};

/** Converts a file waiting in the private bucket and keeps only the result. */
export const processImage = createServerFn({ method: "POST" })
  .validator(
    z.object({
      holding: z.string().regex(/^incoming\/[0-9a-f-]{36}\.[a-z]{3,4}$/),
      name: z.string().min(1).max(200),
      postId: id.nullable(),
    }),
  )
  .handler(async ({ data }): Promise<Uploaded> => {
    await requireAdmin();
    const storage = sessionClient().storage;
    const waiting = storage.from("blog-assets");
    const media = storage.from("blog-media");
    try {
      const download = await waiting.download(data.holding);
      if (download.error) throw new Error("The upload did not arrive. Please try again.");
      const original = Buffer.from(await download.data.arrayBuffer());

      // The same picture again returns the stored copy.
      const contentHash = createHash("sha256").update(original).digest("hex");
      const existing = await rpc<Asset | null>("admin_find_asset", { p_hash: contentHash });
      if (existing && /\.(webp|svg)$/i.test(existing.path)) return existing;

      const { quality } = await rpc<{ quality: number }>("admin_image_settings");
      const image = await convertImage(original, quality);
      const folder = `${data.postId ?? "library"}/${randomUUID()}`;
      const stem = fileStem(data.name);
      const stored: string[] = [];
      const put = async (name: string, body: Buffer, type: string) => {
        const path = `${folder}/${name}`;
        const { error } = await media.upload(path, body, {
          contentType: type,
          cacheControl: "31536000",
          upsert: false,
        });
        if (error) throw new Error(`Saving the picture failed: ${error.message}`);
        stored.push(path);
        return path;
      };
      try {
        const path = await put(`${stem}.${image.ext}`, image.main, image.mime);
        const variants = [];
        for (const v of image.variants) {
          variants.push({
            w: v.w,
            path: await put(`${stem}-w${v.w}.webp`, v.data, "image/webp"),
          });
        }
        const asset = await rpc<Asset>("admin_save_asset", {
          p: {
            postId: data.postId,
            path,
            variants,
            contentHash,
            mime: image.mime,
            sizeBytes: image.main.length,
            width: image.width,
            height: image.height,
            filename: `${stem}.${image.ext}`,
            originalMime: image.originalMime,
            originalBytes: original.length,
          },
        });
        return { ...asset, originalBytes: original.length, bytes: image.main.length };
      } catch (error) {
        if (stored.length) await media.remove(stored);
        throw error;
      }
    } finally {
      // Only the converted picture is kept.
      await waiting.remove([data.holding]);
      // Uploads abandoned by a closed tab are cleared a day later.
      const { data: left } = await waiting.list("incoming", { limit: 100 });
      const old = (left ?? []).filter(
        (f) => f.created_at && Date.now() - Date.parse(f.created_at) > 86_400_000,
      );
      if (old.length) await waiting.remove(old.map((f) => `incoming/${f.name}`));
    }
  });

export const renameMedia = createServerFn({ method: "POST" })
  .validator(z.object({ assetId: id, name: z.string().min(1).max(120) }))
  .handler(async ({ data }) => {
    const asset = await loadAsset(data.assetId);
    const media = sessionClient().storage.from("blog-media");
    const folder = asset.path.slice(0, asset.path.lastIndexOf("/") + 1);
    const ext = asset.path.slice(asset.path.lastIndexOf(".") + 1).toLowerCase();
    // The type of a file never changes with its name.
    const stem = fileStem(data.name.replace(new RegExp(`\\.${ext}$`, "i"), ""));
    if (stem === "file") throw new Error("Use English letters or numbers in the name.");
    const path = `${folder}${stem}.${ext}`;
    const variants = asset.variants.map((v) => ({
      w: v.w,
      path: `${folder}${stem}-w${v.w}.webp`,
    }));
    const moves = [
      [asset.path, path],
      ...asset.variants.map((v, i) => [v.path, variants[i]!.path]),
    ].filter(([from, to]) => from !== to) as [string, string][];
    if (!moves.length) return { filename: `${stem}.${ext}` };

    const copied: string[] = [];
    let old: string[];
    try {
      for (const [from, to] of moves) {
        const { error } = await media.copy(from, to);
        if (error) throw new Error(`Renaming failed: ${error.message}`);
        copied.push(to);
      }
      old = await rpc<string[]>("admin_rename_asset", {
        p_id: asset.id,
        p_filename: `${stem}.${ext}`,
        p_path: path,
        p_variants: variants,
      });
    } catch (error) {
      // Nothing points at the copies yet, so the old name simply stays.
      if (copied.length) await media.remove(copied);
      throw error;
    }
    await media.remove(old);
    return { filename: `${stem}.${ext}` };
  });

const details = z.object({
  id,
  alt: z.string().max(300),
  caption: z.string().max(500),
  credit: z.string().max(300),
  focalX: z.number().min(0).max(1),
  focalY: z.number().min(0).max(1),
});

/** Saves the library details; a new default alt reaches articles without their own. */
export const saveAssetDetails = createServerFn({ method: "POST" })
  .validator(details)
  .handler(async ({ data }) => {
    const before = await loadAsset(data.id);
    const saved = await rpc<Asset>("admin_save_asset", { p: data });
    if (before.alt !== data.alt) {
      const paths = pathsOf(before);
      const revisions = await rpc<Revision[]>("admin_asset_revisions", { p_id: data.id });
      await saveRevisions(revisions, (r) => ({
        source: r.sourceHtml,
        content: applyDefaultAlt(r.sourceHtml, r.contentHtml, paths, data.alt, before.alt),
      }));
    }
    return saved;
  });

export type ArticleAlt = {
  translationId: string;
  language: Language;
  title: string;
  status: string;
  alt: string;
};

/** Where a picture appears inside articles, with the alt text each one gives it. */
export const assetArticles = createServerFn({ method: "POST" })
  .validator(z.object({ assetId: id }))
  .handler(async ({ data }): Promise<ArticleAlt[]> => {
    const asset = await loadAsset(data.assetId);
    const revisions = await rpc<Revision[]>("admin_asset_revisions", { p_id: data.assetId });
    const found = new Map<string, ArticleAlt>();
    // The draft is what the writer is working on, so its text is shown.
    for (const r of [...revisions].sort((a, b) => Number(a.draft) - Number(b.draft))) {
      const alts = altsFor(r.sourceHtml, pathsOf(asset));
      if (!alts.length) continue;
      found.set(r.translationId, {
        translationId: r.translationId,
        language: r.language,
        title: r.title,
        status: r.status,
        alt: alts[0]!,
      });
    }
    return [...found.values()];
  });

export const setArticleAlt = createServerFn({ method: "POST" })
  .validator(z.object({ assetId: id, translationId: id, alt: z.string().max(300) }))
  .handler(async ({ data }) => {
    const asset = await loadAsset(data.assetId);
    const revisions = await rpc<Revision[]>("admin_asset_revisions", { p_id: data.assetId });
    await saveRevisions(
      revisions.filter((r) => r.translationId === data.translationId),
      (r) => applyArticleAlt(r.sourceHtml, r.contentHtml, pathsOf(asset), data.alt, asset.alt),
    );
  });

/** Points every use at the new file and corrects the picture sizes stated in articles. */
export const replaceAsset = createServerFn({ method: "POST" })
  .validator(z.object({ oldId: id, newId: id }))
  .handler(async ({ data }) => {
    const [from, to] = [await loadAsset(data.oldId), await loadAsset(data.newId)];
    const revisions = await rpc<Revision[]>("admin_asset_revisions", { p_id: data.oldId });
    const paths = pathsOf(from);
    await saveRevisions(revisions, (r) => ({
      source: applyNewSize(r.sourceHtml, paths, from, to),
      content: applyNewSize(r.contentHtml, paths, from, to),
    }));
    const old = await rpc<string[]>("admin_replace_asset", {
      p_old: data.oldId,
      p_new: data.newId,
    });
    if (old.length) await sessionClient().storage.from("blog-media").remove(old);
  });

const idList = z.object({
  ids: z.array(id).min(1).max(100, "Choose up to 100 files at a time."),
});

export type DeleteCheck = { id: string; filename: string; blocked: boolean; reason: string };

/** Which of these files can be deleted. Files already gone are left out. */
export const checkDelete = createServerFn({ method: "POST" })
  .validator(idList)
  .handler(({ data }) => rpc<DeleteCheck[]>("admin_delete_check", { p_ids: data.ids }));

export type DeleteResult = { id: string; deleted: boolean; message?: string };

/**
 * Deletes one at a time, so one refusal does not stop the rest. The database
 * refuses files in use and accepts a file that is already gone, so this is safe
 * to repeat.
 */
export const deleteManyMedia = createServerFn({ method: "POST" })
  .validator(idList)
  .handler(async ({ data }): Promise<DeleteResult[]> => {
    await requireAdmin();
    const media = sessionClient().storage.from("blog-media");
    const results: DeleteResult[] = [];
    for (const assetId of new Set(data.ids)) {
      let paths: string[];
      try {
        paths = await rpc<string[]>("admin_delete_asset", { p_id: assetId });
      } catch (error) {
        const inUse = error instanceof Error && error.message === "This file is still in use";
        if (!inUse) console.error(`[admin] delete ${assetId}:`, error);
        results.push({
          id: assetId,
          deleted: false,
          message: inUse ? "This file is still in use" : "It could not be deleted. Try again.",
        });
        continue;
      }
      const result: DeleteResult = { id: assetId, deleted: true };
      if (paths.length) {
        const { error } = await media.remove(paths);
        if (error) {
          console.error(`[admin] delete ${assetId}: ${error.message}`);
          result.message = "Removed from the library, but its stored copy could not be removed.";
        }
      }
      results.push(result);
    }
    return results;
  });

/** At publishing, a shared picture with no library alt takes this article's. */
export const syncAlts = createServerFn({ method: "POST" })
  .validator(z.object({ translationId: id, sourceHtml: z.string().max(1_500_000) }))
  .handler(async ({ data }) => {
    const typed = typedAlts(data.sourceHtml);
    if (!Object.keys(typed).length) return;
    await rpc("admin_sync_alts", {
      p_translation: data.translationId,
      p_alts: typed,
      p_final: true,
    });
  });
