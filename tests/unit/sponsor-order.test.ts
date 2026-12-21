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
  it("favours higher weights without making their order deterministic", () => {
    const rows: SponsorRow[] = [
      { id: 1, name: "Top", weight: 100 },
      { id: 2, name: "Low", weight: 10 },
    ];
    let topFirst = 0;
    let lowFirst = 0;
    for (let bucket = 0; bucket < 800; bucket++) {
      const now = new Date(T0.getTime() + bucket * SPONSOR_REROLL_MS);
      const ordered = orderPublicSponsors(rows, now);
      if (ordered[0].name === "Top") topFirst++;
      else lowFirst++;
    }
    expect(topFirst).toBeGreaterThan(lowFirst);
    expect(lowFirst).toBeGreaterThan(0);
  });

  it("keeps equal-weight sponsors random relative to each other", () => {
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

  it("returns the same order for all callers within the same 10-minute bucket", () => {
    const rows = [
      ...sponsors(8, 50),
      ...sponsors(4, 100).map((row, index) => ({
        ...row,
        id: 100 + index,
        name: `Top ${index + 1}`,
      })),
    ];
    const first = orderPublicSponsors(
      rows,
      new Date("2026-12-21T12:00:01.000Z"),
    );
    const second = orderPublicSponsors(
      rows,
      new Date("2026-12-21T12:09:58.000Z"),
    );
    expect(second.map((row) => row.id)).toEqual(first.map((row) => row.id));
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
