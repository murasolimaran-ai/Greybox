import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { processArticle } from "@/blog/server/sanitize";
import { fillAlts, listImages, mediaPath, typedAlts } from "@/blog/utils/images";
import { runAdmin as run } from "./run.server";

// Only these database functions can be reached through adminCall. Each one also
// checks that the caller is the admin, and row level security applies.
const FUNCTIONS = [
  "admin_me",
  "admin_save_profile",
  "admin_taxonomy",
  "admin_save_category",
  "admin_delete_category",
  "admin_save_tag",
  "admin_delete_tag",
  "admin_list_posts",
  "admin_get_post",
  "admin_ensure_tags",
  "admin_slug_available",
  "admin_description_taken",
  "admin_publish",
  "admin_delete_post",
  "admin_duplicate_post",
  "admin_link_translation",
  "admin_restore_revision",
  "admin_assets",
  "admin_save_asset",
  "admin_delete_asset",
  "admin_seo",
  "admin_delete_redirect",
  "admin_dashboard",
  "admin_calendar",
  "admin_languages",
  "admin_audit",
  "admin_get_settings",
  "admin_save_settings",
  "admin_media",
  "admin_find_asset",
  "admin_replace_asset",
  "admin_save_redirect",
  "admin_analytics",
  "admin_report",
  "admin_subscribers",
  "admin_subscriber",
  "admin_subscriber_action",
  "admin_newsletter_settings",
  "admin_save_newsletter_settings",
  "admin_sendable",
  "admin_audience_count",
  "admin_campaigns",
  "admin_campaign",
  "admin_homepage",
  "admin_save_homepage",
  "admin_category_pins",
  "admin_save_category_pins",
  "admin_ranking",
  "admin_save_ranking",
  "admin_refresh_rankings",
  "admin_brand",
  "admin_save_brand",
  "admin_category_icons",
  "admin_set_category_icon",
  "admin_image_settings",
  "admin_save_image_settings",
  "admin_asset_alts",
  "admin_enquiries",
  "admin_enquiry_action",
] as const;

export type AdminFunction = (typeof FUNCTIONS)[number];

export const adminCall = createServerFn({ method: "POST" })
  .validator(z.object({ fn: z.enum(FUNCTIONS), args: z.string().max(200_000) }))
  .handler(({ data }) => run(data.fn, JSON.parse(data.args) as Record<string, unknown>));

const MAX_SOURCE = 1_500_000;
const optionalId = z.string().uuid().nullable();

/** A draft may be half finished; admin_publish checks it before it goes live. */
export const postSchema = z.object({
  id: z.string().uuid(),
  groupId: optionalId,
  language: z.enum(["en", "tl"]),
  slug: z.string().max(120),
  title: z.string().max(200),
  summary: z.string().max(500),
  contentType: z.enum(["article", "tutorial", "research", "review", "project", "news"]),
  categoryId: optionalId,
  tagIds: z.array(z.string().uuid()).max(30),
  sourceHtml: z.string().max(MAX_SOURCE, "The HTML is too large"),
  sourceCss: z.string().max(MAX_SOURCE, "The CSS is too large"),
  featuredAssetId: optionalId,
  thumbnailAssetId: optionalId,
  ogAssetId: optionalId,
  focusKeyword: z.string().max(100),
  secondaryKeywords: z.string().max(300),
  seoTitle: z.string().max(120),
  metaDescription: z.string().max(320),
  canonicalUrl: z.string().max(300),
  noindex: z.boolean(),
  /** "Original article" was chosen by hand, so leave the translation group. */
  detach: z.boolean().optional(),
});

export type PostInput = z.infer<typeof postSchema>;

const saveSchema = postSchema.extend({
  /** The draft version this editor started from. */
  version: z.number().int().min(0),
  /** One id per open editor, and a counter, so late older saves are ignored. */
  session: z.string().uuid(),
  seq: z.number().int().min(1),
});

export type Saved = { id: string; groupId: string; version: number; savedAt: string };

/** Sanitises on the server, then saves the draft. Safe to repeat. */
export const autosavePost = createServerFn({ method: "POST" })
  .validator(saveSchema)
  .handler(async ({ data }) => {
    const { html, css, toc, readingMinutes } = processArticle(data.sourceHtml, data.sourceCss);

    // Pictures without alt text show the one from the Media Library.
    const paths = listImages(html).flatMap((image) => mediaPath(image.src) ?? []);
    const contentHtml = paths.length
      ? fillAlts(html, JSON.parse(await run("admin_asset_alts", { p_paths: paths })))
      : html;
    const saved = await run("admin_autosave_post", {
      p: { ...data, contentHtml, contentCss: css, toc, readingMinutes },
    });
    const typed = typedAlts(data.sourceHtml);
    if (Object.keys(typed).length) {
      // The draft is saved; a problem here must not report a failed save.
      await run("admin_sync_alts", { p_translation: data.id, p_alts: typed, p_final: false }).catch(
        () => {},
      );
    }
    return JSON.parse(saved) as Saved;
  });

export const previewArticle = createServerFn({ method: "POST" })
  .validator(
    z.object({ sourceHtml: z.string().max(MAX_SOURCE), sourceCss: z.string().max(MAX_SOURCE) }),
  )
  .handler(async ({ data }) => {
    if ((await run("admin_me", {})) === "null") throw new Error("Please log in again.");
    return processArticle(data.sourceHtml, data.sourceCss);
  });
