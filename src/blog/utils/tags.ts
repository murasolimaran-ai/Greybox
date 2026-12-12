import { LIMITS } from "./rules";
import { slugify } from "./slug";

export const MAX_TAGS = LIMITS.TAG_MAX;

/** "C++" and "C#" must not both become "c". */
export const tagSlug = (name: string) =>
  slugify(name.replace(/\+/g, " plus ").replace(/#/g, " sharp "));

export const tagKey = (name: string) => tagSlug(name) || name.toLowerCase();

const isMixed = (name: string) => name !== name.toLowerCase() && name !== name.toUpperCase();

/** Splits pasted text on commas, semicolons, tabs and new lines, without duplicates. */
export function parseTags(text: string): string[] {
  const found = new Map<string, string>();
  for (const part of text.split(/[,;\t\r\n]+/)) {
    const name = part.replace(/\s+/g, " ").trim().slice(0, 60).trim();
    if (!name) continue;
    const key = tagKey(name);
    const seen = found.get(key);
    // "Machine Learning" reads better than "MACHINE LEARNING".
    if (seen === undefined || (!isMixed(seen) && isMixed(name))) found.set(key, name);
  }
  return [...found.values()];
}
