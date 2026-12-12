import { countWords, LIMITS } from "./rules";

/**
 * Suggestions for the SEO step, worked out from the article itself.
 * Nothing here knows search volume or difficulty, so none is shown or implied.
 */
export type Suggestions = {
  focusKeyword: string;
  secondaryKeywords: string[];
  seoTitle: string;
  metaDescription: string;
  slug: string;
};

const STOP = new Set(
  (
    "a about above after again all also am an and any are as at be because been before being below between both but by " +
    "can could did do does doing down during each few for from further had has have having he her here hers him his how " +
    "i if in into is it its just like make makes more most my no nor not now of off on once only or other our out over " +
    "own same she should so some such than that the their them then there these they this those through to too under " +
    "until up use used using very was we were what when where which while who why will with would you your " +
    "one two get got can't don't isn't it's let lets way ways new many much may might must also still even well"
  ).split(" "),
);

const words = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? []).map((w) =>
    w.replace(/^['-]+|['-]+$/g, ""),
  );

const meaningful = (w: string) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w);

/** Most useful one and two word phrases, title words counting more than body words. */
export function topPhrases(title: string, body: string, limit = 8): string[] {
  const score = new Map<string, number>();
  const add = (list: string[], weight: number) => {
    for (let i = 0; i < list.length; i++) {
      const one = list[i]!;
      if (meaningful(one)) score.set(one, (score.get(one) ?? 0) + weight);
      const next = list[i + 1];
      if (next && meaningful(one) && meaningful(next)) {
        const two = `${one} ${next}`;
        score.set(two, (score.get(two) ?? 0) + weight * 2.2);
      }
    }
  };
  add(words(title), 6);
  add(words(body), 1);
  return [...score.entries()]
    .filter(([phrase, n]) => n >= (phrase.includes(" ") ? 3 : 4))
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([phrase]) => phrase)
    .reduce<string[]>((kept, phrase) => {
      // Skip a phrase that only repeats a word already inside a kept phrase.
      const overlaps = kept.some((k) => k === phrase || k.split(" ").includes(phrase));
      return overlaps || kept.length >= limit ? kept : [...kept, phrase];
    }, []);
}

function cutWords(text: string, max: number) {
  const list = text.trim().split(/\s+/);
  return list.length <= max ? text.trim() : list.slice(0, max).join(" ");
}

export function suggestTitle(title: string, brand = "GreyBox Blog") {
  const t = title.trim().replace(/\s+/g, " ");
  if (!t) return "";
  const chars = [...t].length;
  if (chars > LIMITS.SEO_TITLE_MAX) {
    const cut = t.slice(0, LIMITS.SEO_TITLE_MAX + 1);
    const at = cut.lastIndexOf(" ");
    return (at > 20 ? cut.slice(0, at) : cut.slice(0, LIMITS.SEO_TITLE_MAX)).replace(
      /[\s,:;–-]+$/,
      "",
    );
  }
  if (chars < LIMITS.SEO_TITLE_MIN) {
    const longer = `${t} | ${brand}`;
    return [...longer].length <= LIMITS.SEO_TITLE_MAX ? longer : t;
  }
  return t;
}

export function suggestDescription(summary: string, body: string) {
  const source =
    summary.trim() && countWords(summary) >= LIMITS.META_MIN_WORDS ? summary : `${summary} ${body}`;
  const sentences =
    source
      .replace(/\s+/g, " ")
      .trim()
      .match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [];
  let out = "";
  for (const s of sentences) {
    const next = `${out} ${s.trim()}`.trim();
    if (countWords(next) > LIMITS.META_MAX_WORDS) {
      if (countWords(out) >= LIMITS.META_MIN_WORDS) break;
      out = cutWords(next, LIMITS.META_MAX_WORDS - 2).replace(/[\s,;:–-]+$/, "") + ".";
      break;
    }
    out = next;
    if (countWords(out) >= LIMITS.META_MIN_WORDS) break;
  }
  return countWords(out) >= LIMITS.META_MIN_WORDS ? out : "";
}

export function suggestSlug(title: string) {
  const parts = words(title).filter((w) => !STOP.has(w));
  let slug = "";
  for (const part of parts) {
    const clean = part.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (!clean) continue;
    const next = slug ? `${slug}-${clean}` : clean;
    if (next.length > 60) break;
    slug = next;
  }
  return slug.length >= LIMITS.SLUG_MIN ? slug : "";
}

export function suggest(input: { title: string; summary: string; text: string }): Suggestions {
  const phrases = topPhrases(input.title, input.text);
  const focus = phrases.find((p) => p.includes(" ")) ?? phrases[0] ?? "";
  const secondary = phrases.filter((p) => p !== focus && !focus.split(" ").includes(p));
  return {
    focusKeyword: focus,
    secondaryKeywords: secondary.slice(0, LIMITS.SECONDARY_MAX - 1),
    seoTitle: suggestTitle(input.title),
    metaDescription: suggestDescription(input.summary, input.text),
    slug: suggestSlug(input.title),
  };
}
