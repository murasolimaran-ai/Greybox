/** The three public endpoints: scheduler, delivery webhook and one-click unsubscribe. */
import { createHash, timingSafeEqual } from "node:crypto";

import { Resend } from "resend";

import { SITE_URL } from "@/lib/seo";
import { serverEnv } from "../env.server";
import { secretClient } from "../supabase.server";
import { runWorker } from "./worker.server";

const text = (status: number, body: string) =>
  new Response(body, { status, headers: { "cache-control": "no-store" } });

const digest = (value: string) => createHash("sha256").update(value).digest();

export async function runRequest(request: Request) {
  const secret = serverEnv("NEWSLETTER_CRON_SECRET");
  const given = request.headers.get("x-cron-secret") ?? "";
  if (!secret || !timingSafeEqual(digest(secret), digest(given))) return text(401, "Not allowed");
  const result = await runWorker();
  return Response.json(result, { headers: { "cache-control": "no-store" } });
}

type Event = {
  type: string;
  data?: {
    email_id?: string;
    bounce?: { type?: string; message?: string };
    failed?: { reason?: string };
    suppressed?: { message?: string };
  };
};

export async function webhookRequest(request: Request) {
  const webhookSecret = serverEnv("RESEND_WEBHOOK_SECRET");
  const db = secretClient();
  if (!webhookSecret || !db) return text(503, "Webhook is not configured");

  const payload = await request.text();
  if (payload.length > 100_000) return text(413, "Too large");
  const id = request.headers.get("svix-id") ?? "";
  let event: Event;
  try {
    // Verifying needs no API access; the key is only required by the constructor.
    event = new Resend(serverEnv("RESEND_API_KEY") || "re_verify_only").webhooks.verify({
      payload,
      webhookSecret,
      headers: {
        id,
        timestamp: request.headers.get("svix-timestamp") ?? "",
        signature: request.headers.get("svix-signature") ?? "",
      },
    }) as Event;
  } catch {
    return text(401, "Bad signature");
  }

  const messageId = event.data?.email_id;
  if (event.type.startsWith("email.") && messageId) {
    const { error } = await db.rpc("nl_event", {
      p_event_id: id,
      p_type: event.type,
      p_message_id: messageId,
      p_bounce: event.data?.bounce?.type ?? "",
      p_detail:
        event.data?.bounce?.message ??
        event.data?.failed?.reason ??
        event.data?.suppressed?.message ??
        "",
    });
    // An error status makes the provider send the event again later.
    if (error) return text(500, "Not saved");
  }
  return text(200, "ok");
}

const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Mail apps post here from their own "Unsubscribe" button. */
export async function oneClickRequest(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!TOKEN.test(token)) return text(400, "Bad link");
  // Opening the link must not unsubscribe, because scanners open links.
  if (request.method !== "POST") {
    return Response.redirect(`${SITE_URL}/blog/unsubscribe/${token}`, 302);
  }
  const db = secretClient();
  if (!db) return text(503, "Unavailable");
  const { error } = await db.rpc("subscriber_unsubscribe", { p_token: token });
  return error ? text(500, "Please try again") : text(200, "You are unsubscribed");
}
