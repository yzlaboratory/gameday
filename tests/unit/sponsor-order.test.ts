import { describe, it, expect } from "vitest";
import {
  SPONSOR_REROLL_MS,
  orderPublicSponsors,
  sponsorRerollBucket,
} from "../../server/sponsor-order.mjs";

interface SponsorRow {
  id: number;
  name: string;
  weight: number;
}

function sponsors(count: number, weight = 50): SponsorRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Sponsor ${index + 1}`,
    weight,
  }));
}

const T0 = new Date("2026-12-21T12:00:00.000Z");

describe("sponsorRerollBucket", () => {
  it("groups timestamps into 10-minute buckets", () => {
    expect(SPONSOR_REROLL_MS).toBe(600000);
    expect(sponsorRerollBucket(new Date("2026-12-21T12:00:00.000Z"))).toBe(
      sponsorRerollBucket(new Date("2026-12-21T12:09:59.999Z")),
    );
    expect(sponsorRerollBucket(new Date("2026-12-21T12:09:59.999Z")) + 1).toBe(
      sponsorRerollBucket(new Date("2026-12-21T12:10:00.000Z")),
    );
  });
});

describe("orderPublicSponsors", () => {
  it("puts higher weights first and keeps weight groups separate", () => {
    const rows = [
      { id: 1, name: "Low", weight: 50 },
      { id: 2, name: "Top", weight: 100 },
      { id: 3, name: "Mid", weight: 80 },
      { id: 4, name: "LowTwo", weight: 50 },
      { id: 5, name: "MidTwo", weight: 80 },
    ];
    const ordered = orderPublicSponsors(rows, T0);
    expect(ordered.map((row) => row.name).slice(0, 1)).toEqual(["Top"]);
    expect(
      new Set(ordered.slice(1, 3).map((row) => row.name)),
    ).toEqual(new Set(["Mid", "MidTwo"]));
    expect(
      new Set(ordered.slice(3).map((row) => row.name)),
    ).toEqual(new Set(["Low", "LowTwo"]));
  });

  it("returns the same order for all callers within the same 10-minute bucket", () => {
    const rows = sponsors(12);
    const first = orderPublicSponsors(rows, new Date("2026-12-21T12:00:01.000Z"));
    const second = orderPublicSponsors(rows, new Date("2026-12-21T12:09:58.000Z"));
    expect(second.map((row) => row.id)).toEqual(first.map((row) => row.id));
  });

  it("rerolls the equal-weight order in a later 10-minute bucket", () => {
    const rows = sponsors(12);
    const signatures = new Set<string>();
    for (let minute = 0; minute < 6; minute++) {
      const now = new Date(T0.getTime() + minute * SPONSOR_REROLL_MS);
      signatures.add(
        orderPublicSponsors(rows, now)
          .map((row) => row.id)
          .join(","),
      );
    }
    expect(signatures.size).toBeGreaterThan(1);
  });

  it("keeps every sponsor exactly once and does not mutate the input", () => {
    const rows = sponsors(20);
    const ids = rows.map((row) => row.id);
    const ordered = orderPublicSponsors(rows, T0);
    expect(ordered).toHaveLength(20);
    expect(ordered.map((row) => row.id).sort((a, b) => a - b)).toEqual(ids);
    expect(rows.map((row) => row.id)).toEqual(ids);
  });
});
