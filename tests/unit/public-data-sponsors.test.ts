import { describe, it, expect } from "vitest";
import {
  orderSponsors,
  type PublicSponsor,
} from "../../src/utilities/publicData";

function sponsor(
  name: string,
  money: number,
  order: number,
): PublicSponsor {
  return {
    Name: name,
    Title: "",
    Link: `https://example.com/${name}`,
    ImageUrl: `/media/${name}.webp`,
    hasBackground: false,
    money,
    order,
  };
}

describe("orderSponsors", () => {
  it("orders by contribution weight first, then display order, then name", () => {
    const input = [
      sponsor("Low", 10, 1),
      sponsor("HighB", 50, 2),
      sponsor("HighA", 50, 1),
      sponsor("Mid", 30, 1),
    ];
    expect(orderSponsors(input).map((s) => s.Name)).toEqual([
      "HighA",
      "HighB",
      "Mid",
      "Low",
    ]);
  });

  it("breaks ties by name when weights and display orders match", () => {
    const input = [sponsor("Zeta", 20, 1), sponsor("Alpha", 20, 1)];
    expect(orderSponsors(input).map((s) => s.Name)).toEqual([
      "Alpha",
      "Zeta",
    ]);
  });

  it("treats missing weights and orders as zero", () => {
    const input = [sponsor("B", 0, 0), sponsor("A", 0, 0)];
    expect(orderSponsors(input).map((s) => s.Name)).toEqual(["A", "B"]);
  });

  it("does not mutate its input", () => {
    const input = [sponsor("B", 1, 2), sponsor("A", 2, 1)];
    const snapshot = input.map((s) => s.Name);
    orderSponsors(input);
    expect(input.map((s) => s.Name)).toEqual(snapshot);
  });

  it("is deterministic across repeated calls", () => {
    const input = [sponsor("A", 10, 3), sponsor("B", 10, 1), sponsor("C", 20, 2)];
    const first = orderSponsors(input).map((s) => s.Name);
    for (let i = 0; i < 10; i++) {
      expect(orderSponsors(input).map((s) => s.Name)).toEqual(first);
    }
  });
});
