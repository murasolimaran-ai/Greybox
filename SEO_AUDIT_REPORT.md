# SEO Audit Report — Greybox (www.greybox.company)

Stack: TanStack Start + Vite + Nitro + React (SSR), deployed on Vercel. Audit date: 2026-12-10.

| # | File | Existing | Issue | Fix | Benefit | Priority |
|---|------|----------|-------|-----|---------|----------|
| 1 | `public/sitemap.xml` | Listed `/faq`, no projects, no lastmod | `/faq` does not exist (404 in sitemap); 15 project pages missing | Rebuilt: 31 valid URLs with lastmod | Clean crawl signals | Critical |
| 2 | `src/routes/*.tsx` | Per-page title/description/canonical; og:url, og:image, twitter:image only on home | Inconsistent social/canonical metadata | Shared `seoHead()` in `src/lib/seo.ts` used by every route | Consistent metadata | High |
| 3 | `src/lib/seo.ts` | Org JSON-LD email `greybox885@gmail.com` | Differs from site contact `hello@greybox.company` | Corrected | Entity consistency | High |
| 4 | `src/routes/projects.$slug.tsx` | Titles contained emoji (e.g. "☕ Coffee Shop…"), og:type article | Poor SERP titles | Emoji stripped, descriptive title, breadcrumb schema | Better snippets | Medium |
| 5 | `src/routes/services.tsx` | One page for all services | No per-service URLs for non-brand queries | 5 dedicated service pages `/services/<slug>` | Ranking surface | High |
| 6 | Whole site | No blog | No informational content | `/blog` + 3 original guides | Long-tail queries | Medium |
| 7 | Home title/description | "Greybox \| Web Design & Development" | No location/service context; brand name collides with other "Greybox/Graybex" entities (see GSC) | Title/description include "Chennai", services | Disambiguation | High |
| 8 | `src/routes/index.tsx` | Hero background is a 2 MB PNG, not preloaded | Slow LCP | Use existing 128 KB WebP + preload with fetchpriority=high | LCP | High |
| 9 | `about_photo/*.png/.jpg` | 1.7 MB and 1.5 MB team photos | Heavy images | WebP copies (57 KB / 91 KB); originals kept | Page weight | Medium |
| 10 | `__root.tsx` | Google Fonts stylesheet render-blocking | Delays first render | **Not changed** (see remaining issues) | — | Medium |
| 11 | JSON-LD | Organization + WebSite only | No Service/Breadcrumb/Article | Added Service, BreadcrumbList, Article | Rich understanding | Medium |
| 12 | Footer/nav | Services link to one page | Weak internal linking | Footer links to each service, Blog | Crawl paths | Medium |
| 13 | 404 pages | Return HTTP 404 (correct) | — | none | — | OK |
| 14 | `robots.txt` | Allows all, references sitemap | None; no private routes exist | unchanged | — | OK |

Not touched: `vercel.json`, build config, environment, auth, Supabase (none present in repo).

## Google Search Console data (export 2026-12-10, last 16 months)
- Total: 5 clicks, 387 impressions. All 12 listed queries are brand or misspellings ("greybox" 127 impressions, position 8.0, 0 clicks; "graybex.com…" queries belong to a different company).
- Pages: `/` 387 impressions / 5 clicks (CTR 1.29%, pos 11.4); `/privacy-policy` 2; non-www `https://greybox.company/` 1.
- Countries: US 108 impressions (pos 17.3, 0 clicks), India 80 (1 click), UK 14 (1), NL 8 (1), DE 6 (1).
- Devices: desktop 271 imp / 5 clicks, mobile 112 / 0, tablet 4 / 0.
- No non-brand query has any impressions yet. /work, /services, /about, /contact and project pages have none.
