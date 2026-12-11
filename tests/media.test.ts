import { expect, it } from "vitest";

import { countText, places, roles, usedText } from "@/admin/media/format";

const usage = [
  { kind: "featured", id: "a", title: "One" },
  { kind: "inline", id: "a", title: "One" },
  { kind: "author", id: null, title: "Writer" },
];

it("counts each article once", () => {
  expect(places({ usage })).toHaveLength(2);
  expect(usedText({ usage })).toBe("Used in 2");
  expect(usedText({ usage: [] })).toBe("Not used");
  expect(roles({ usage })).toBe("Featured image, Inline image, Author image");
});

it("says files only when something selected is not an image", () => {
  const image = { mime: "image/webp" };
  expect(countText([image])).toBe("1 image");
  expect(countText([image, image])).toBe("2 images");
  expect(countText([image, { mime: "application/pdf" }])).toBe("2 files");
});
