import { Resend } from "resend";

import { mediaUrl } from "@/blog/utils/media";
import { SITE_URL } from "@/lib/seo";
import { serverEnv } from "../env.server";
import { renderEmail, type EmailArticle } from "./template";

/** Null until the key and sender are set. */
export function mailer() {
  const key = serverEnv("RESEND_API_KEY");
  const from = serverEnv("NEWSLETTER_FROM");
  return key && from ? { resend: new Resend(key), from } : null;
}

export function buildMessage(
  from: string,
  to: string,
  article: EmailArticle,
  intro: string,
  token: string,
) {
  const email = renderEmail({
    article,
    intro,
    token,
    siteUrl: SITE_URL,
    imageUrl: article.image ? mediaUrl(article.image) : null,
  });
  const replyTo = serverEnv("NEWSLETTER_REPLY_TO");
  return {
    from,
    to: [to],
    ...(replyTo ? { replyTo } : {}),
    subject: email.subject,
    html: email.html,
    text: email.text,
    headers: {
      // One-click unsubscribe for mail apps.
      "List-Unsubscribe": `<${SITE_URL}/api/newsletter/unsubscribe?token=${token}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
