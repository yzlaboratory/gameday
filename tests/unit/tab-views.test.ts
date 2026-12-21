import { describe, it, expect } from "vitest";
import { bucketForPath, utcDay, TAB_BUCKETS } from "../../server/tab-views.mjs";

describe("bucketForPath", () => {
  it("maps the public tabs and article paths to buckets", () => {
    expect(bucketForPath("/")).toBe("start");
    expect(bucketForPath("/spiele")).toBe("spiele");
    expect(bucketForPath("/spiele/")).toBe("spiele");
    expect(bucketForPath("/Training")).toBe("training");
    expect(bucketForPath("/news")).toBe("news");
    expect(bucketForPath("/news/")).toBe("news");
    expect(bucketForPath("/news/saisonstart-2026")).toBe("artikel");
    expect(bucketForPath("/news/a/b/")).toBe("artikel");
  });

  it("ignores untracked paths and invalid input", () => {
    expect(bucketForPath("/Impressum")).toBeNull();
    expect(bucketForPath("/Datenschutzerklaerung")).toBeNull();
    expect(bucketForPath("/admin")).toBeNull();
    expect(bucketForPath("/admin/login")).toBeNull();
    expect(bucketForPath("/gibts-nicht")).toBeNull();
    expect(bucketForPath("/newsfoo")).toBeNull();
    expect(bucketForPath("")).toBeNull();
    expect(bucketForPath(null)).toBeNull();
    expect(bucketForPath(undefined)).toBeNull();
    expect(bucketForPath(42)).toBeNull();
  });

  it("exposes the five canonical buckets", () => {
    expect(TAB_BUCKETS).toEqual(["start", "spiele", "training", "news", "artikel"]);
  });
});

describe("utcDay", () => {
  it("formats a date as YYYY-MM-DD in UTC", () => {
    expect(utcDay(new Date("2026-12-21T23:59:59.000Z"))).toBe("2026-12-21");
    expect(utcDay()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
