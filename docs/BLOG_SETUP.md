# GreyBox Blog: setup and operations

The blog is at `/blog`, the admin at `/admin`. Portfolio pages are unchanged. Until the database is
set up, `/blog` keeps showing the original three-article pages.

## 1. Database

In Supabase, open **SQL Editor** and run each file in `supabase/migrations/` **in file-name order**,
once:

1. `..._blog_schema.sql`: tables, permissions, audit trail
2. `..._blog_public_api.sql`: functions the public blog uses
3. `..._blog_admin_api.sql`: functions the admin uses
4. `..._blog_storage_and_jobs.sql`: storage buckets and the scheduled-publishing job
5. `..._blog_seed.sql`: 8 categories and the 3 existing articles

If file 4 reports a `pg_cron` error, enable **pg_cron** under Database > Extensions and run it again.
Scheduled articles appear on time even without the job; it only updates their status label.

## 2. Supabase settings

- **Authentication > Sign In / Providers:** turn **off** "Allow new users to sign up". Keep the Email
  provider on (the user ID login uses it internally).
- **Authentication > Multi-Factor:** keep TOTP enabled if you want two-factor login.

## 3. Environment variables (`.env.local`)

| Name | Where it comes from | Visible in browser |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Project Settings > API | Yes |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Project Settings > API Keys (`sb_publishable_…`) | Yes |
| `SUPABASE_SECRET_KEY` | Project Settings > API Keys (`sb_secret_…`) | **No, never** |
| `VISITOR_HASH_SALT` | any long random text | No |
| `ADMIN_SETUP_CODE` | any text you choose | No |

`VITE_SUPABASE_ANON_KEY` also works in place of the publishable key.

## 4. Run on your computer

```bash
npm install
npm run dev        # http://localhost:8080/admin
```

Open `/admin`, register once (name, user ID, mobile, password, confirm, setup code). After that only
login is available. Restart `npm run dev` after changing `.env.local`.

## Storage buckets (created by file 4)

| Bucket | Access | Holds |
| --- | --- | --- |
| `blog-media` | public read, admin write | article images, thumbnails, covers, author photo, fonts, media |
| `blog-assets` | private | the original HTML and ZIP files you upload |

## How access is protected

- Row level security on every table. Signed-out visitors can read published content only.
- There can be only one admin row, enforced by a database index.
- Every admin function checks the signed-in admin, a still-valid session, and the 2FA step if enabled.
- Uploaded HTML is cleaned on the server (no scripts, handlers, frames or forms), its CSS is limited
  to the article area, and the preview runs in a sandboxed frame.
- Registration, login, likes, views and newsletter sign-ups are rate limited.

## Forgot the password?

There is no email reset, because the login uses a user ID. In the SQL Editor run, with your own
values (this stays in your project):

```sql
update auth.users
set encrypted_password = extensions.crypt('NEW-PASSWORD-HERE', extensions.gen_salt('bf'))
where id = (select id from public.admin_profile);
```

Lost your authenticator app:

```sql
delete from auth.mfa_factors where user_id = (select id from public.admin_profile);
```

## Before deploying to Vercel

1. Add all five variables in Vercel > Project > Settings > Environment Variables.
2. Use a separate Supabase project for production if you want test data kept apart, and run the same
   migration files there. Register the admin on the live site straight after deploying.
3. Commit and push. Do not force-push or rewrite history (the repository is connected to Lovable).
4. After deploying, open `/blog`, `/sitemap.xml` and `/admin`. Submit the new sitemap in Google
   Search Console.
5. Take backups: the Supabase free plan has no automatic backups you can restore from. Export the
   database from time to time, or move to a paid plan, and keep copies of your original uploads.

## Tests

```bash
npm test           # sanitiser, CSS scoping, ZIP asset mapping, slugs
npm run build      # type check and production build
```

## Known limits

- Images are resized to WebP in the browser at upload. No AVIF, and no cropping (focal point only).
- The visual editor simplifies custom layouts; it warns first. The code editor keeps HTML exactly.
- Category, tags and content type apply to both languages and change as soon as you save.
- "Popular" and view numbers come from this site only: one view per reader per article per day, with
  obvious bots skipped. Clearing cookies counts as a new reader.
- Upload at most 10 MB per file and 50 MB per ZIP. Inline SVG and embedded videos (iframes) are
  removed; upload SVG or video files instead.
- One admin only, so there are no author or editor roles.
- The newsletter form stores email addresses; nothing is sent yet.
- `/sitemap.xml` is built from the database and covers the portfolio and the blog. New portfolio pages
  that are not services or projects must be added in `src/blog/server/feeds.ts`.
