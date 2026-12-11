/** The newsletter email. Pure, so the preview and the real send are identical. */
export type EmailArticle = {
  translationId: string;
  language: "en" | "tl";
  title: string;
  summary: string;
  slug: string;
  category: string;
  author: string;
  publishedAt: string;
  image: string | null;
};

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const date = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

export function renderEmail({
  article,
  intro,
  siteUrl,
  imageUrl,
  token,
}: {
  article: EmailArticle;
  intro: string;
  siteUrl: string;
  imageUrl: string | null;
  token: string;
}) {
  const link = `${siteUrl}/blog/${article.language}/${article.slug}`;
  const preferences = `${siteUrl}/blog/preferences/${token}`;
  const unsubscribe = `${siteUrl}/blog/unsubscribe/${token}`;
  const meta = [article.category, article.author, date.format(new Date(article.publishedAt))]
    .filter(Boolean)
    .join(" · ");
  const introHtml = intro.trim()
    ? `<p style="margin:0 0 20px;white-space:pre-line">${escape(intro.trim())}</p>`
    : "";
  const imageHtml = imageUrl
    ? `<a href="${escape(link)}"><img src="${escape(imageUrl)}" alt="" width="552" style="display:block;width:100%;height:auto;border-radius:10px;margin:0 0 20px"></a>`
    : "";

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(article.title)}</title></head>
<body style="margin:0;padding:0;background:#F7F8FC;color:#171B2D;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F8FC"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border:1px solid #E7E8EF;border-radius:14px">
<tr><td style="padding:24px 24px 0">
<a href="${escape(siteUrl)}/blog" style="color:#171B2D;text-decoration:none;font-weight:bold"><img src="${escape(siteUrl)}/greybox-logo-email.png" alt="" width="32" height="32" style="vertical-align:middle;border-radius:8px;margin-right:10px">GreyBox Blog</a>
</td></tr>
<tr><td style="padding:20px 24px 28px">
${introHtml}${imageHtml}
<h1 style="margin:0 0 8px;font-size:24px;line-height:1.3">${escape(article.title)}</h1>
<p style="margin:0 0 14px;color:#73788B;font-size:13px">${escape(meta)}</p>
<p style="margin:0 0 22px">${escape(article.summary)}</p>
<a href="${escape(link)}" style="display:inline-block;background:#635BDB;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:9px">Read article</a>
</td></tr>
<tr><td style="padding:18px 24px;border-top:1px solid #E7E8EF;color:#73788B;font-size:12px">
You receive this because you subscribed to GreyBox Blog.<br>
<a href="${escape(preferences)}" style="color:#5149C6">Manage preferences</a> &nbsp;·&nbsp; <a href="${escape(unsubscribe)}" style="color:#5149C6">Unsubscribe</a>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    "GreyBox Blog",
    intro.trim(),
    article.title,
    meta,
    article.summary,
    `Read article: ${link}`,
    `Manage preferences: ${preferences}`,
    `Unsubscribe: ${unsubscribe}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject: article.title, html, text, unsubscribe };
}
