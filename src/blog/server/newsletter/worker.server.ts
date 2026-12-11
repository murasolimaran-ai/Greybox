/**
 * Sends the groups that are due. The database decides what is due and remembers
 * every group, so this can be called any number of times.
 */
import { secretClient } from "../supabase.server";
import { buildMessage, mailer } from "./mail.server";
import { classifySendError } from "./send-errors";
import type { EmailArticle } from "./template";

type Job = {
  sendKey: string;
  intro: string;
  articles: Partial<Record<"en" | "tl", EmailArticle>>;
  recipients: { id: string; email: string; token: string; language: "en" | "tl" }[];
};

export type WorkerResult = { sent: number; problem: string };

export async function runWorker(budgetMs = 45_000): Promise<WorkerResult> {
  const db = secretClient();
  const mail = mailer();
  if (!db || !mail) {
    return {
      sent: 0,
      problem: "Sending is not set up: SUPABASE_SECRET_KEY, RESEND_API_KEY or NEWSLETTER_FROM.",
    };
  }

  const started = Date.now();
  let sent = 0;
  while (Date.now() - started < budgetMs) {
    const { data, error } = await db.rpc("nl_claim");
    if (error) {
      console.error(`[newsletter] claim: ${error.message}`);
      return { sent, problem: "The sending queue could not be read." };
    }
    const job = data as Job | null;
    if (!job) break;

    const messages = job.recipients.map((r) =>
      buildMessage(mail.from, r.email, job.articles[r.language]!, job.intro, r.token),
    );
    const result = await mail.resend.batch.send(messages, {
      idempotencyKey: `nl-${job.sendKey}`,
    });
    const ids = result.data?.data;

    if (result.error || !ids || ids.length !== job.recipients.length) {
      const failure = classifySendError(result.error);
      console.error(`[newsletter] send: ${failure.code} ${failure.message}`);
      await db.rpc("nl_failed", {
        p_key: job.sendKey,
        p_kind: failure.kind,
        p_code: failure.code,
        p_message: failure.message,
      });
      return { sent, problem: failure.message };
    }

    const stored = await db.rpc("nl_sent", {
      p_results: job.recipients.map((r, i) => ({ id: r.id, messageId: ids[i]!.id })),
    });
    // If this fails the group is retried with the same key, so nothing is sent twice.
    if (stored.error) return { sent, problem: "The send results could not be saved." };
    sent += job.recipients.length;
    // Stay well under the provider's request rate.
    await new Promise((done) => setTimeout(done, 250));
  }
  return { sent, problem: "" };
}
