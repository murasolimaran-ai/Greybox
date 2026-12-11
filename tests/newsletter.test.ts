import { describe, expect, it } from "vitest";

import { bucketLabel, grainFor, indiaToday, rangeFor } from "../src/admin/analytics/range";
import { classifySendError } from "../src/blog/server/newsletter/send-errors";
import { renderEmail } from "../src/blog/server/newsletter/template";

const none = { from: "", to: "" };

describe("date filters", () => {
  const today = "2026-03-01";
  it("builds each preset in India calendar days", () => {
    expect(rangeFor("today", none, today)).toEqual({ from: today, to: today, grain: "hour" });
    expect(rangeFor("yesterday", none, today).from).toBe("2026-02-28");
    expect(rangeFor("7d", none, today)).toMatchObject({ from: "2026-02-23", grain: "day" });
    expect(rangeFor("30d", none, today)).toMatchObject({ from: "2026-01-31", grain: "day" });
    expect(rangeFor("month", none, today).from).toBe("2026-03-01");
    expect(rangeFor("lastMonth", none, today)).toMatchObject({
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(rangeFor("3y", none, today)).toMatchObject({ from: "2023-03-02", grain: "month" });
  });
  it("accepts a custom range in either order and groups by length", () => {
    const range = rangeFor("custom", { from: "2026-05-01", to: "2026-01-01" }, today);
    expect(range).toEqual({ from: "2026-01-01", to: "2026-05-01", grain: "week" });
    expect(grainFor("2026-01-01", "2026-01-02")).toBe("hour");
  });
  it("uses the India date, not the UTC date", () => {
    expect(indiaToday(new Date("2026-03-01T20:00:00Z"))).toBe("2026-03-02");
  });
  it("labels hours as given", () => {
    expect(bucketLabel("2026-03-01T14:00:00", "hour")).toBe("14:00");
  });
});

describe("newsletter email", () => {
  const email = renderEmail({
    siteUrl: "https://example.com",
    imageUrl: null,
    token: "abc",
    intro: "<script>alert(1)</script>",
    article: {
      translationId: "1",
      language: "tl",
      title: 'A "quoted" <title>',
      summary: "Short",
      slug: "my-post",
      category: "Web",
      author: "Admin",
      publishedAt: "2026-03-01T00:00:00Z",
      image: null,
    },
  });
  it("escapes everything the admin typed", () => {
    expect(email.html).not.toContain("<script>");
    expect(email.html).not.toContain('<title>A "quoted"');
  });
  it("links the article, preferences and unsubscribe", () => {
    for (const body of [email.html, email.text]) {
      expect(body).toContain("https://example.com/blog/tl/my-post");
      expect(body).toContain("https://example.com/blog/preferences/abc");
      expect(body).toContain("https://example.com/blog/unsubscribe/abc");
    }
  });
});

describe("send errors", () => {
  const kind = (name: string, statusCode: number | null) =>
    classifySendError({ name, statusCode, message: "x" }).kind;
  it("decides what may be retried", () => {
    expect(kind("daily_quota_exceeded", 429)).toBe("quota");
    expect(kind("rate_limit_exceeded", 429)).toBe("retry");
    expect(kind("application_error", null)).toBe("retry");
    expect(kind("internal_server_error", 500)).toBe("retry");
    expect(kind("validation_error", 403)).toBe("hold");
    expect(kind("invalid_idempotent_request", 409)).toBe("unknown");
    expect(classifySendError(null).kind).toBe("retry");
  });
});
