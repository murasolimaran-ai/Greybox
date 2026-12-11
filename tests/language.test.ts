import { describe, expect, it } from "vitest";

import { addressLanguage } from "@/blog/utils/language";

describe("addressLanguage", () => {
  it("opens /blog in Tanglish unless English is asked for", () => {
    expect(addressLanguage("/blog", undefined)).toBe("tl");
    expect(addressLanguage("/blog/", undefined)).toBe("tl");
    expect(addressLanguage("/blog", "tl")).toBe("tl");
    expect(addressLanguage("/blog", "en")).toBe("en");
  });

  it("leaves other pages as they were", () => {
    expect(addressLanguage("/blog/categories", undefined)).toBe("en");
    expect(addressLanguage("/blog/about", "tl")).toBe("tl");
    expect(addressLanguage("/blog/en/some-article", undefined)).toBe("en");
    expect(addressLanguage("/blog/tl/some-article", undefined)).toBe("tl");
  });
});
