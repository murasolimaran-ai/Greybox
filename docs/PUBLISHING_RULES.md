# Publishing rules

Drafts and autosave are never checked. The rules apply when you press **Next** (the fields of that step), and when you **Publish**, **Schedule** or **Update** (everything). The database checks the same rules, so a call that skips the screen is refused too.

All numbers are in one file, `src/blog/utils/rules.ts` (`LIMITS`). The database copy is in `supabase/migrations/20261211000017_publish_rules.sql`. `tests/rules.test.ts` fails if the two differ. To change a limit, change both.

## Article (blocks publishing)

| Step | Rule |
|---|---|
| Details | Title 10 or more characters. Slug 3–120, valid, unique per language. Category chosen and active. 3–8 tags. Short description 25 or more words. Author name set on the Profile page. |
| Language | The article cannot clash with an existing translation. |
| Editor | 400 or more visible words (not code, styles, drawings, alt text or hidden blocks). 4 or more H2 headings (a heading that repeats the title does not count). |
| Media | Chosen featured and thumbnail images are 16:9. |
| SEO | SEO title 30 or more characters (the article title is used when empty). Meta description 25 or more words (the short description is used when empty) and not the same as another article. Exactly one focus keyword. 2 or more different secondary keywords. Canonical empty or `https://`. |

Warnings only: title over 100 characters, description over 35 words, SEO title over 60, meta description outside about 140–160 characters, more than 5 secondary keywords, focus keyword not in the text, empty or repeated headings, H1 in the content, skipped heading levels, images without alt text, missing files, no featured or social image, noindex on, canonical pointing to another page of this site.

## Category (blocks saving)

Name 3–60 (no duplicate names). Slug 3–80, valid, unique. Description 20–40 words. SEO title entered (30–60 characters is best). SEO description 25–35 words. Status Active or Inactive. Image optional.

## Good to know

- A published article that no longer meets the rules stays live. **Update** is refused until it does.
- An inactive category blocks Publish and Update. Existing articles are never moved to another category.
- A scheduled article is checked when it is scheduled, not again when it goes live.
- The database cannot always see text hidden by CSS. The editor is the stricter count.
- An older article with more than 8 tags keeps them, but cannot be published until some are removed.
