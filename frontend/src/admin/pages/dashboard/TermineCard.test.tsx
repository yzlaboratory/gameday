import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { TermineCard } from "./TermineCard";

describe("TermineCard", () => {
  it.each([
    "Nächste Termine",
    "bald",
    "Bald verfügbar.",
  ])("renders %s", (text) => {
    const { getByText } = render(<TermineCard />);
    expect(getByText(text)).toBeTruthy();
  });
});
