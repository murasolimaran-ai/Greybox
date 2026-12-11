import type { Card } from "@/blog/types";

/**
 * The six cards on the Latest tab: the three newest articles, then the three the
 * admin pinned. Nothing appears twice; empty places take the next newest.
 */
export function latestSix(newest: Card[], pinned: Card[]): Card[] {
  const top = newest.slice(0, 3);
  const used = new Set(top.map((c) => c.id));
  const second: Card[] = [];
  for (const card of [...pinned, ...newest.slice(3)]) {
    if (second.length === 3) break;
    if (used.has(card.id)) continue;
    used.add(card.id);
    second.push(card);
  }
  return [...top, ...second];
}

/** Published article count, rounded down to tens: 8 → "0+", 28 → "20+". */
export const articleCountLabel = (count: number) => `${Math.floor(count / 10) * 10}+`;
