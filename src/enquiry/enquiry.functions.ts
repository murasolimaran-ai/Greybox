import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requester } from "@/blog/server/visitor.server";
import { checkEnquiry } from "./validate";

const MESSAGES = {
  invalid: "Please check the details and try again.",
  limit: "You have sent several messages already. Please contact us on WhatsApp.",
  slow: "The server took too long to answer. Please try again, or send it to us on WhatsApp.",
  failed:
    "Your message was not saved because of a problem on our side. Please try again, or send it to us on WhatsApp.",
} as const;

export type EnquiryResult = { ok: true } | { ok: false; message: string };

const refuse = (reason: keyof typeof MESSAGES): EnquiryResult => ({
  ok: false,
  message: MESSAGES[reason],
});

/**
 * Saves an enquiry from the portfolio. It is listed in the admin under Enquiries.
 * "ok" is only returned with the id of the saved record. Sending the same message again is safe:
 * the database answers with the first record.
 */
export const sendEnquiry = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().max(200),
      phone: z.string().max(60),
      email: z.string().max(300),
      message: z.string().max(6000),
      source: z.string().max(200),
      // Hidden from people. Bots fill it, and now and then a browser does, so nobody is told
      // that a message arrived when it was not saved.
      website: z.string().max(200),
    }),
  )
  .handler(async ({ data }): Promise<EnquiryResult> => {
    const { fields, ok } = checkEnquiry(data);
    if (!ok) return refuse("invalid");
    if (data.website) return refuse("failed");

    const who = requester();
    if (!who) {
      console.error("[enquiry] SUPABASE_SECRET_KEY or VISITOR_HASH_SALT is not set");
      return refuse("failed");
    }

    const signal = AbortSignal.timeout(10_000);
    const problem = (step: string, error: { code?: string; message: string }) => {
      console.error(`[enquiry] ${step}: ${error.code ?? ""} ${error.message}`);
      return refuse(signal.aborted ? "slow" : "failed");
    };

    const limit = await who.client
      .rpc("hit_rate_limit", { p_key: `enquiry:${who.ipHash}`, p_max: 5, p_window_seconds: 3600 })
      .abortSignal(signal);
    if (limit.error) return problem("hit_rate_limit", limit.error);
    if (limit.data !== true) return refuse("limit");

    const source = /^\/[\w/.-]*$/.test(data.source) ? data.source : "";
    const saved = await who.client
      .rpc("submit_enquiry", { p: { ...fields, source } })
      .abortSignal(signal);
    if (saved.error) return problem("submit_enquiry", saved.error);
    if (typeof saved.data !== "string" || !saved.data) {
      return problem("submit_enquiry", { message: "no record id returned" });
    }
    return { ok: true };
  });
