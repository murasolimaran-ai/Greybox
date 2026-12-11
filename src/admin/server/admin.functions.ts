import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { processArticle } from "@/blog/server/sanitize";
import { sessionClient } from "@/blog/server/supabase.server";
import { SLUG_PATTERN } from "@/blog/utils/slug";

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
  "admin_slug_available",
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
] as const;

export type AdminFunction = (typeof FUNCTIONS)[number];

async function run(fn: string, args: Record<string, unknown>) {
  const session = sessionClient();
  const { data: claims } = await session.auth.getClaims();
  if (!claims?.claims) throw new Error("Your session has ended. Please log in again.");
  const { data, error } = await session.rpc(fn, args);
  if (error) {
    // Messages raised by our own functions are safe to show; hide the rest.
    if (error.code === "P0001" || error.code === "42501") throw new Error(error.message);
    if (error.code === "23505") throw new Error("That name or URL slug is already used.");
    console.error(`[admin] ${fn}: ${error.code} ${error.message}`);
    throw new Error("The database rejected the request. Check the values and try again.");
  }
  return JSON.stringify(data ?? null);
}

export const adminCall = createServerFn({ method: "POST" })
  .validator(z.object({ fn: z.enum(FUNCTIONS), args: z.string().max(200_000) }))
  .handler(({ data }) => run(data.fn, JSON.parse(data.args) as Record<string, unknown>));

const MAX_SOURCE = 1_500_000;
const optionalId = z.string().uuid().nullable();

export const postSchema = z.object({
  id: optionalId,
  groupId: optionalId,
  language: z.enum(["en", "tl"]),
  slug: z.string().max(120).regex(SLUG_PATTERN, "The URL slug may use a-z, 0-9 and dashes"),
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
  canonicalUrl: z.union([z.literal(""), z.string().url().startsWith("https://").max(300)]),
  noindex: z.boolean(),
});

export type PostInput = z.infer<typeof postSchema>;

/** Sanitises on the server, then saves the draft. Returns the article id. */
export const savePost = createServerFn({ method: "POST" })
  .validator(postSchema)
  .handler(async ({ data }) => {
    const { html, css, toc, readingMinutes } = processArticle(data.sourceHtml, data.sourceCss);
    const id = await run("admin_save_post", {
      p: { ...data, contentHtml: html, contentCss: css, toc, readingMinutes },
    });
    return JSON.parse(id) as string;
  });

export const previewArticle = createServerFn({ method: "POST" })
  .validator(
    z.object({ sourceHtml: z.string().max(MAX_SOURCE), sourceCss: z.string().max(MAX_SOURCE) }),
  )
  .handler(async ({ data }) => {
    if ((await run("admin_me", {})) === "null") throw new Error("Please log in again.");
    return processArticle(data.sourceHtml, data.sourceCss);
  });
