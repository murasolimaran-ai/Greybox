import { describe, expect, it } from "vitest";

import { parseTags, tagSlug } from "../src/blog/utils/tags";

describe("parseTags", () => {
  it("splits on commas, semicolons and new lines", () => {
    expect(parseTags("AI, Machine Learning;Python\nWeb Development\r\nDocker")).toEqual([
      "AI",
      "Machine Learning",
      "Python",
      "Web Development",
      "Docker",
    ]);
  });

  it("ignores case and extra spaces when removing duplicates", () => {
    expect(parseTags("AI, ai, MACHINE LEARNING, Machine   Learning , Deep Learning,, ")).toEqual([
      "AI",
      "Machine Learning",
      "Deep Learning",
    ]);
  });

  it("keeps C, C++ and C# apart", () => {
    expect(parseTags("C, C++, C#")).toHaveLength(3);
    expect(tagSlug("C++")).toBe("c-plus-plus");
    expect(tagSlug("Generative AI")).toBe("generative-ai");
  });
});
