/** Admin actions that send email. Every one first proves the caller is the admin. */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { serverEnv } from "@/blog/server/env.server";
import { buildMessage, mailer } from "@/blog/server/newsletter/mail.server";
import { renderEmail, type EmailArticle } from "@/blog/server/newsletter/template";
import { runWorker } from "@/blog/server/newsletter/worker.server";
import { secretClient } from "@/blog/server/supabase.server";
import { mediaUrl } from "@/blog/utils/media";
import { SITE_URL } from "@/lib/seo";
import { runAdmin as run } from "./run.server";

const uuid = z.string().uuid();
/** A link that matches no subscriber, for previews and test emails. */
const NO_SUBSCRIBER = "00000000-0000-0000-0000-000000000000";

async function requireAdmin() {
  if ((await run("admin_me", {})) === "null") throw new Error("Please log in again.");
}

async function snapshot(translationId: string) {
  const article = JSON.parse(
    await run("admin_snapshot", { p_translation: translationId }),
  ) as EmailArticle | null;
  if (!article) throw new Error("Only published articles can be sent.");
  return article;
}

export const previewEmail = createServerFn({ method: "POST" })
  .validator(z.object({ translationId: uuid, intro: z.string().max(1000) }))
  .handler(async ({ data }) => {
    const article = await snapshot(data.translationId);
    const { subject, html } = renderEmail({
      article,
      intro: data.intro,
      siteUrl: SITE_URL,
      imageUrl: article.image ? mediaUrl(article.image) : null,
      token: NO_SUBSCRIBER,
    });
    return { subject, html };
  });

/** Sends one email to one address. It counts against the sending limit. */
export const sendTestEmail = createServerFn({ method: "POST" })
  .validator(
    z.object({
      translationId: uuid,
      intro: z.string().max(1000),
      to: z.string().trim().email().max(200),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: boolean; message: string }> => {
    const article = await snapshot(data.translationId);
    const db = secretClient();
    const mail = mailer();
    if (!db || !mail) {
      return {
        ok: false,
        message: "Set SUPABASE_SECRET_KEY, RESEND_API_KEY and NEWSLETTER_FROM first.",
      };
    }
    const reserved = await db.rpc("nl_reserve", { p_n: 1 });
    if (reserved.data !== true) {
      return { ok: false, message: "The email sending limit is used up for now." };
    }
    const message = buildMessage(mail.from, data.to, article, data.intro, NO_SUBSCRIBER);
    const { error } = await mail.resend.emails.send({
      ...message,
      subject: `[Test] ${message.subject}`,
    });
    return error
      ? { ok: false, message: error.message }
      : { ok: true, message: `Test email accepted for ${data.to}.` };
  });

const audience = z.object({
  mode: z.enum(["all", "en", "tl", "both", "categories", "custom"]),
  categoryIds: z.array(uuid).max(100),
  subscriberIds: z.array(uuid).max(2000),
});

/** Creates the campaign, then sends the first batch straight away. */
export const createCampaign = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().trim().max(200),
      translationIds: z.array(uuid).min(1).max(2),
      audience,
      intro: z.string().max(1000),
      ordering: z.enum(["oldest", "newest"]),
      firstBatch: z.number().int().min(1).max(1000),
      batchSize: z.number().int().min(1).max(1000),
      intervalHours: z.number().int().min(1).max(720),
      clientKey: uuid,
      confirmDuplicate: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    const id = JSON.parse(await run("admin_create_campaign", { p: data })) as string;
    return { id, ...(await runWorker()) };
  });

export const campaignAction = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid, action: z.enum(["pause", "resume", "cancel", "retry", "send"]) }))
  .handler(async ({ data }) => {
    if (data.action === "send") {
      // "Send due now": the same work the scheduler does.
      await requireAdmin();
      return runWorker();
    }
    await run("admin_campaign_action", { p_id: data.id, p_action: data.action });
    return data.action === "resume" || data.action === "retry"
      ? runWorker()
      : { sent: 0, problem: "" };
  });

/** Which sending settings are missing. Names only, never values. */
export const sendingStatus = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  return [
    "SUPABASE_SECRET_KEY",
    "RESEND_API_KEY",
    "NEWSLETTER_FROM",
    "RESEND_WEBHOOK_SECRET",
    "NEWSLETTER_CRON_SECRET",
  ].filter((name) => !serverEnv(name));
});
