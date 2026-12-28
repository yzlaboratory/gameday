import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { KpiStrip } from "./KpiStrip";

const baseProps = {
  news: { published: 12, drafts: 2, scheduled: 1, withdrawn: 0 },
  sponsors: { active: 8, paused: 1, archived: 3 },
  vorstand: { active: 7, withoutPortrait: 1 },
  views: {
    start: 40,
    spiele: 21,
    training: 12,
    news: 9,
    artikel: 18,
    total: 100,
  },
};

describe("KpiStrip", () => {
  it("renders all four cards in a 4-col grid", () => {
    const { container } = render(<KpiStrip {...baseProps} />);
    const grid = container.querySelector("[data-testid=kpi-strip]");
    expect(grid).not.toBeNull();
    expect(grid!.childElementCount).toBe(4);
  });

  it.each([
    ["Meldungen", "12", "+1 geplant · 2 Entwürfe"],
    ["Aktive Sponsoren", "8", "1 pausiert · 3 archiviert"],
    ["Vorstandsmitglieder", "7", "1 ohne Portrait"],
  ])("shows the %s count and composed subline", (label, value, sub) => {
    const { getByText } = render(<KpiStrip {...baseProps} />);
    expect(getByText(label)).toBeTruthy();
    expect(getByText(value)).toBeTruthy();
    expect(getByText(sub)).toBeTruthy();
  });

  it("shows the 7-day page-view total and per-tab breakdown", () => {
    const { getByText } = render(<KpiStrip {...baseProps} />);
    expect(getByText("Seitenaufrufe / 7 T.")).toBeTruthy();
    expect(getByText("100")).toBeTruthy();
    expect(
      getByText("Start 40 · Spiele 21 · Training 12 · News 9 · Artikel 18"),
    ).toBeTruthy();
  });

  it("shows a muted placeholder card when no page-view data is available", () => {
    const { getByText } = render(
      <KpiStrip
        news={baseProps.news}
        sponsors={baseProps.sponsors}
        vorstand={baseProps.vorstand}
        views={null}
      />,
    );
    expect(getByText("Seitenaufrufe / 7 T.")).toBeTruthy();
    expect(getByText("Noch keine Daten")).toBeTruthy();
    expect(getByText("—")).toBeTruthy();
  });

  it("renders the value 0 (not as 'falsy hidden')", () => {
    const { getAllByText, getByText } = render(
      <KpiStrip
        news={{ published: 0, drafts: 0, scheduled: 0, withdrawn: 0 }}
        sponsors={{ active: 0, paused: 0, archived: 0 }}
        vorstand={{ active: 0, withoutPortrait: 0 }}
      />,
    );
    expect(getAllByText("0")).toHaveLength(3);
    expect(getByText("Noch keine Daten")).toBeTruthy();
  });
});
