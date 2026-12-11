import { describe, expect, it } from "vitest";

import type { Card } from "@/blog/types";
import { articleCountLabel, latestSix } from "@/blog/utils/home";

const cards = (...ids: string[]) => ids.map((id) => ({ id }) as Card);
const ids = (list: Card[]) => list.map((c) => c.id).join("");

describe("latest six", () => {
  const newest = cards("a", "b", "c", "d", "e", "f");
  it("shows three newest then the pinned ones", () => {
    expect(ids(latestSix(newest, cards("x", "y", "z")))).toBe("abcxyz");
  });
  it("never repeats and fills gaps with the next newest", () => {
    expect(ids(latestSix(newest, cards("b", "x")))).toBe("abcxde");
    expect(ids(latestSix(newest, []))).toBe("abcdef");
  });
  it("shows what exists when there are fewer than six", () => {
    expect(ids(latestSix(cards("a", "b"), cards("a")))).toBe("ab");
  });
});

it("rounds the article count down to tens", () => {
  const table = [8, 11, 19, 20, 28, 60, 69, 70].map(articleCountLabel);
  expect(table).toEqual(["0+", "10+", "10+", "20+", "20+", "60+", "60+", "70+"]);
});
