import { createHash, randomUUID } from "node:crypto";

import { createServerFn } from "@tanstack/react-start";
import {
  getCookies,
  getRequestHeader,
  getRequestIP,
  setCookie,
} from "@tanstack/react-start/server";
import { z } from "zod";

import { isConfigured } from "@/blog/config/env";
import type {
  Article,
  ArticleList,
  Card,
  Category,
  CategoryPage,
  Home,
  Language,
  Site,
} from "@/blog/types";
import { CONSENT } from "@/blog/config/consent";
import { serverEnv } from "./env.server";
import { publicClient, secretClient } from "./supabase.server";

const language = z.enum(["en", "tl"]);

/** Returns null when Supabase is missing or failing, so pages can fall back. */
async function read<T>(fn: string, args: Record<string, unknown> = {}): Promise<T | null> {
  if (!isConfigured) return null;
  const { data, error } = await publicClient().rpc(fn, args);
  if (error) {
    console.error(`[blog] ${fn}: ${error.message}`);
    return null;
  }
  return data as T;
}

/**
 * For pages: null only when Supabase is not set up (the old pages are shown then).
 * A failing database is an error the reader is told about, without its details.
 */
async function load<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  if (!isConfigured) return null;
  const { data, error } = await publicClient().rpc(fn, args);
  if (error) {
    console.error(`[blog] ${fn}: ${error.message}`);
    throw new Error("unavailable");
  }
  return data as T;
}

export const getHome = createServerFn({ method: "GET" })
  .validator(z.object({ lang: language }))
  .handler(({ data }) => load<Home>("blog_home", { p_lang: data.lang }));

export const getList = createServerFn({ method: "GET" })
  .validator(
    z.object({
      lang: language.nullable(),
      q: z.string().max(100),
      category: z.string().max(120).nullable(),
      page: z.number().int().min(1).max(500),
    }),
  )
  .handler(async ({ data }) => {
    const [list, categories] = await Promise.all([
      load<ArticleList>("blog_list", {
        p_lang: data.lang,
        p_q: data.q,
        p_category: data.category,
        p_page: data.page,
      }),
      load<Category[]>("blog_categories", { p_lang: data.lang }),
    ]);
    return list && categories ? { ...list, categories } : null;
  });

export const getSite = createServerFn({ method: "GET" })
  .validator(z.object({ lang: language }))
  .handler(({ data }) => read<Site>("blog_site", { p_lang: data.lang }));

export const getCategory = createServerFn({ method: "GET" })
  .validator(
    z.object({
      lang: language,
      slug: z.string().max(120),
      sort: z.enum(["all", "latest", "popular"]),
      page: z.number().int().min(1).max(500),
    }),
  )
  .handler(async ({ data }): Promise<CategoryPage | null | "unavailable" | { to: string }> => {
    if (!isConfigured) return "unavailable";
    const category = await load<CategoryPage>("blog_category", {
      p_lang: data.lang,
      p_slug: data.slug,
      p_sort: data.sort,
      p_page: data.page,
    });
    if (category) return category;
    // A renamed category sends old links to its new address.
    const to = await read<string>("blog_redirect", { p_path: `/blog/category/${data.slug}` });
    return to ? { to } : null;
  });

export type Suggestions = { tags: string[]; articles: Card[] };

/** Tags and articles offered while the reader types in the search box. */
export const getSuggestions = createServerFn({ method: "GET" })
  .validator(z.object({ lang: language, q: z.string().trim().min(2).max(100) }))
  .handler(async ({ data }): Promise<Suggestions> => {
    const found = await read<Suggestions>("blog_suggest", { p_lang: data.lang, p_q: data.q });
    return found ?? { tags: [], articles: [] };
  });

export type ArticleResult =
  | { kind: "article"; article: Article }
  | { kind: "redirect"; to: string }
  | { kind: "missing"; other: { language: Language; slug: string } | null }
  | { kind: "unavailable" };

export const getArticle = createServerFn({ method: "GET" })
  .validator(z.object({ lang: language, slug: z.string().max(140) }))
  .handler(async ({ data }): Promise<ArticleResult> => {
    if (!isConfigured) return { kind: "unavailable" };
    const client = publicClient();
    const find = (lang: Language) =>
      client.rpc("blog_article", { p_lang: lang, p_slug: data.slug });

    const { data: article, error } = await find(data.lang);
    if (error) {
      console.error(`[blog] blog_article: ${error.message}`);
      throw new Error("unavailable");
    }
    if (article) return { kind: "article", article: article as Article };

    const { data: to } = await client.rpc("blog_redirect", {
      p_path: `/blog/${data.lang}/${data.slug}`,
    });
    if (typeof to === "string") return { kind: "redirect", to };

    // Same slug in the other language: offer it instead of guessing.
    const otherLanguage: Language = data.lang === "en" ? "tl" : "en";
    const { data: other } = await find(otherLanguage);
    return {
      kind: "missing",
      other: other ? { language: otherLanguage, slug: data.slug } : null,
    };
  });

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

/** Anonymous reader id: a random cookie, stored only as a salted hash. */
function reader() {
  const client = secretClient();
  const salt = serverEnv("VISITOR_HASH_SALT");
  if (!client || !salt) return null;
  let id = getCookies()["gb_reader"];
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = randomUUID();
    setCookie("gb_reader", id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env["NODE_ENV"] === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  const address = getRequestIP({ xForwardedFor: true }) ?? "unknown";
  return { client, hash: sha(salt + id), ipHash: sha(salt + address).slice(0, 32) };
}

async function allowed(
  client: NonNullable<ReturnType<typeof secretClient>>,
  key: string,
  max: number,
  seconds: number,
) {
  const { data } = await client.rpc("hit_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: seconds,
  });
  return data === true;
}

export type LikeState = { count: number; liked: boolean } | null;

/** Counts the view and returns this reader's like state. */
export const openArticle = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }): Promise<LikeState> => {
    const who = reader();
    if (!who || !(await allowed(who.client, `view:${who.ipHash}`, 120, 600))) return null;
    const agent = getRequestHeader("user-agent") ?? "";
    if (
      !/bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python-requests/i.test(
        agent,
      )
    ) {
      await who.client.rpc("record_view", { p_translation: data.id, p_hash: who.hash });
    }
    const { data: state } = await who.client.rpc("like_article", {
      p_translation: data.id,
      p_hash: who.hash,
    });
    return state as LikeState;
  });

export const setLike = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().uuid(), liked: z.boolean() }))
  .handler(async ({ data }): Promise<LikeState> => {
    const who = reader();
    if (!who || !(await allowed(who.client, `like:${who.ipHash}`, 30, 600))) return null;
    const { data: state } = await who.client.rpc("like_article", {
      p_translation: data.id,
      p_hash: who.hash,
      p_like: data.liked,
    });
    return state as LikeState;
  });

const SUBSCRIBE_MESSAGES: Record<string, string> = {
  new: "Thank you. You are subscribed to GreyBox Blog.",
  already: "You are already subscribed to GreyBox Blog.",
  resubscribed: "Welcome back. You are subscribed again.",
  suppressed: "We cannot send email to this address. Please contact us.",
};

export const subscribe = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email: z.string().trim().email().max(200),
      name: z.string().trim().max(80),
      lang: language,
      sourceType: z.enum(["home", "article", "category", "language"]),
      translationId: z.string().uuid().nullable(),
      categorySlug: z.string().max(120).nullable(),
      // Hidden from people; only bots fill it.
      website: z.string().max(200),
    }),
  )
  .handler(async ({ data }) => {
    const who = reader();
    if (!who) return { ok: false, message: "Subscriptions are not open yet." };
    if (!(await allowed(who.client, `subscribe:${who.ipHash}`, 5, 3600))) {
      return { ok: false, message: "Too many attempts. Please try again later." };
    }
    if (data.website) return { ok: true, message: SUBSCRIBE_MESSAGES["new"]! };
    const { website: _unused, ...fields } = data;
    const { data: result, error } = await who.client.rpc("subscribe_v2", {
      p: { ...fields, consentVersion: CONSENT.version },
    });
    const message = SUBSCRIBE_MESSAGES[String(result)];
    return error || !message
      ? { ok: false, message: "Something went wrong. Please try again." }
      : { ok: result !== "suppressed", message };
  });

const token = z.string().uuid();

export type Subscription = {
  email: string;
  status: "active" | "unsubscribed" | "suppressed";
  preference: "en" | "tl" | "both";
  language: Language;
  bothMode: "preferred" | "all";
} | null;

/** For the private link in each newsletter. The address is partly hidden. */
export const getSubscription = createServerFn({ method: "GET" })
  .validator(z.object({ token }))
  .handler(async ({ data }): Promise<Subscription> => {
    const client = secretClient();
    if (!client) return null;
    const { data: row } = await client.rpc("subscriber_by_token", { p_token: data.token });
    const found = row as Subscription;
    if (!found) return null;
    const [name = "", domain = ""] = found.email.split("@");
    return { ...found, email: `${name.slice(0, 2)}•••@${domain}` };
  });

export const changeSubscription = createServerFn({ method: "POST" })
  .validator(
    z.discriminatedUnion("action", [
      z.object({ action: z.literal("unsubscribe"), token }),
      z.object({
        action: z.literal("update"),
        token,
        preference: z.enum(["en", "tl", "both"]),
        language,
        bothMode: z.enum(["preferred", "all"]),
      }),
    ]),
  )
  .handler(async ({ data }): Promise<boolean> => {
    const who = reader();
    if (!who || !(await allowed(who.client, `prefs:${who.ipHash}`, 30, 3600))) return false;
    const { data: ok } =
      data.action === "unsubscribe"
        ? await who.client.rpc("subscriber_unsubscribe", { p_token: data.token })
        : await who.client.rpc("subscriber_update", {
            p_token: data.token,
            p_preference: data.preference,
            p_language: data.language,
            p_both_mode: data.bothMode,
          });
    return ok === true;
  });
