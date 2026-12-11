# Newsletter setup (Resend)

Do the steps in this order. The database must be updated **before** the new code goes live,
or the new admin pages and the subscribe form will show errors.

## 1. Update the database

In Supabase → **SQL Editor**, run these files one at a time, in this order, each once:

1. `supabase/migrations/20261211000006_blog_media_seo.sql`
2. `supabase/migrations/20261211000007_blog_subscribers.sql`
3. `supabase/migrations/20261211000008_blog_campaigns.sql`
4. `supabase/migrations/20261211000009_blog_analytics.sql`

They only add to the database. Existing articles and subscribers are kept, and the code that
is live today keeps working after they run.

## 2. Verify your sending domain in Resend

1. Resend → **Domains** → **Add domain** → `greybox.company`.
2. Copy the SPF and DKIM records Resend shows into the DNS settings of your domain.
3. Add a DMARC record: type `TXT`, name `_dmarc`, value `v=DMARC1; p=none;`
4. Wait until Resend shows the domain as **Verified**.

Resend cannot send from a Gmail address. Use an address on your domain as the sender and put
your Gmail address in `NEWSLETTER_REPLY_TO`.

Until the domain is verified, a campaign pauses itself and shows Resend's message.

## 3. Add the settings

In Vercel → your project → **Settings → Environment Variables** (Production), then redeploy.
The same names go in `.env.local` for local use.

| Name | Value |
| --- | --- |
| `SUPABASE_SECRET_KEY` | Supabase → Settings → API keys → secret key |
| `RESEND_API_KEY` | Resend → API Keys |
| `NEWSLETTER_FROM` | `GreyBox Blog <blog@greybox.company>` |
| `NEWSLETTER_REPLY_TO` | the address that should receive replies |
| `RESEND_WEBHOOK_SECRET` | from step 4 |
| `NEWSLETTER_CRON_SECRET` | a long random text (already generated in your `.env.local`) |

None of these may start with `VITE_`.

## 4. Add the delivery webhook

Resend → **Webhooks** → **Add webhook**:

- Endpoint: `https://www.greybox.company/api/newsletter/webhook`
- Events: `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained`,
  `email.failed`, `email.suppressed`

Copy its **signing secret** (`whsec_…`) into `RESEND_WEBHOOK_SECRET` and redeploy.

Without the webhook, emails stay at "Sent" and never show "Delivered".

## 5. Switch on the scheduler

The database calls the site every minute while something is due. In the Supabase SQL Editor,
run this once, replacing the second value with your `NEWSLETTER_CRON_SECRET`:

```sql
select vault.create_secret('https://www.greybox.company/api/newsletter/run', 'newsletter_url');
select vault.create_secret('PASTE-YOUR-NEWSLETTER_CRON_SECRET', 'newsletter_secret');
```

Check that the job exists, and look at recent calls (status 200 is good, 401 means the two
secrets do not match):

```sql
select jobname, schedule, active from cron.job where jobname = 'gb-newsletter';
select status_code, content, created from net._http_response order by created desc limit 5;
```

If the job is missing, enable the `pg_cron` and `pg_net` extensions under **Database →
Extensions** and run the last block of migration 8 again.

## 6. First real test

1. Subscribe on the blog with your own address.
2. In `/admin`, open **All Blog Posts → Send Newsletter**, send a test email, then send a
   campaign to "Chosen subscribers" containing only you.
3. The campaign page should show **Sent**, then **Delivered**.
4. Open the unsubscribe link in the email and check the status in **Subscribers**.

To try a bounce without harming your reputation, subscribe `bounced@resend.dev`.

## How sending works

- Default batches: 99 immediately, then 100 every 24 hours, oldest subscriber first.
- Resend's free plan allows 100 emails a day (the day resets at 05:30 India time) and 3,000 a
  month. Every campaign and test email shares that limit. Anything over it waits, and the
  campaign page says so. Change the limits in **Settings → Newsletter** if you upgrade.
- Automatic email on publishing is **off** until you tick it in **Settings → Newsletter**.
- A send whose result is unknown after 23 hours is marked **unknown** and is never resent.
- Unsubscribed, bounced and complaining addresses are never emailed.

There is no email verification, so someone can subscribe another person's address. Resend may
pause an account whose bounce rate passes 4% or spam complaints pass 0.08%; watch the
**Failed and bounced** filter on campaigns.
