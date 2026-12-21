import { describe, it, expect } from "vitest";
import {
  formatDate,
  formatKickoff,
  formatKickoffDay,
} from "../../src/utilities/format";

describe("formatDate", () => {
  it("formats a date as dd.mm.yyyy with leading zeros", () => {
    expect(formatDate("2026-03-22T12:00:00")).toBe("22.03.2026");
    expect(formatDate("2026-01-05T12:00:00")).toBe("05.01.2026");
  });

  it("returns a dash for missing or invalid input", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(formatDate("")).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
  });
});

describe("formatKickoff", () => {
  it("returns German weekday abbreviation, full date and zero-padded time", () => {
    expect(formatKickoff("2026-04-19T15:00:00")).toEqual({
      weekday: "So.",
      date: "19.04.2026",
      time: "15:00",
    });
    expect(formatKickoff("2027-02-28T14:30:00")).toEqual({
      weekday: "So.",
      date: "28.02.2027",
      time: "14:30",
    });
    expect(formatKickoff("2026-08-03T09:05:00")).toEqual({
      weekday: "Mo.",
      date: "03.08.2026",
      time: "09:05",
    });
  });

  it("returns dashes for an invalid kickoff", () => {
    expect(formatKickoff("nope")).toEqual({
      weekday: "—",
      date: "—",
      time: "—",
    });
  });

  it("joins weekday and date for card headers", () => {
    expect(formatKickoffDay(formatKickoff("2026-04-19T15:00:00"))).toBe(
      "So., 19.04.2026",
    );
  });
});
