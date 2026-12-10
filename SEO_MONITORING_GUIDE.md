# Search Console Monitoring Guide

1. Use a Domain property (DNS verification) so www, non-www and http are all included. Do not change existing verification records.
2. After deployment, open Sitemaps → submit `https://www.greybox.company/sitemap.xml`.
3. URL Inspection → Request indexing for: `/`, the 5 `/services/*` pages, `/blog` and the 3 articles. Indexing is Google's decision; do not assume pages are indexed until Inspection says so.
4. Check Pages (Indexing) after 1–2 weeks for "Crawled – not indexed" or "Duplicate" statuses.
5. Check Settings → Core Web Vitals (needs enough real-user data) and run PageSpeed Insights on `/` and a service page.
6. Confirm `http://` and `https://greybox.company` redirect to `https://www.greybox.company` (Vercel → Domains).
7. Review Performance monthly: filter queries not containing "greybox" to see non-brand impressions; compare against `SEO_KEYWORD_MAPPING.md`.
8. Re-export the report in 4–6 weeks and update the keyword map using real queries.
9. Optional: add real company profile URLs to `sameAs` once they exist.
