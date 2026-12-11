import { expect, it } from "vitest";

import { cropArea, is16x9, outputSize } from "@/blog/utils/ratio";

it("accepts only 16:9", () => {
  expect(is16x9(1600, 900)).toBe(true);
  expect(is16x9(1280, 720)).toBe(true);
  expect(is16x9(1200, 800)).toBe(false);
  expect(is16x9(1000, 1000)).toBe(false);
  expect(is16x9(null, 720)).toBe(false);
});

it("crops without stretching and stays inside the picture", () => {
  for (const [w, h] of [
    [1200, 800],
    [1000, 1000],
    [4000, 900],
  ] as const) {
    const crop = cropArea(w, h, 1.5, 1, 1);
    expect(crop.width / crop.height).toBeCloseTo(16 / 9);
    expect(crop.x + crop.width).toBeLessThanOrEqual(w + 0.001);
    expect(crop.y + crop.height).toBeLessThanOrEqual(h + 0.001);
    const out = outputSize(crop.width);
    expect(is16x9(out.width, out.height)).toBe(true);
    expect(out.width).toBeLessThanOrEqual(1920);
  }
});
