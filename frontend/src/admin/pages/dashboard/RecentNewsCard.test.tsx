import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RecentNewsCard } from "./RecentNewsCard";
import type { News, NewsStatus } from "../../types";

function n(
  over: Partial<News> & { id: number; status: NewsStatus; updatedAt: string },
): News {
  return {
    slug: `n-${over.id}`,
    title: `News ${over.id}`,
    tag: "Allgemein",
    short: "",
    longHtml: "",
    blocks: [],
    publishAt: null,
    hero: null,
    createdAt: over.updatedAt,
    ...over,
  };
}

function renderCard(news: News[], limit?: number) {
  return render(
    <MemoryRouter>
      <RecentNewsCard news={news} limit={limit} />
    </MemoryRouter>,
  );
}

describe("RecentNewsCard", () => {
  it("renders newest items first by updatedAt", () => {
    const { container } = renderCard([
      n({ id: 1, status: "published", updatedAt: "2026-04-20T10:00:00Z", title: "Old" }),
      n({ id: 2, status: "published", updatedAt: "2026-04-22T10:00:00Z", title: "Mid" }),
      n({ id: 3, status: "published", updatedAt: "2026-04-23T10:00:00Z", title: "New" }),
    ]);
    const titles = Array.from(container.querySelectorAll("a")).map(
      (row) => row.querySelector(".font-medium")?.textContent,
    );
    expect(titles).toEqual(["New", "Mid", "Old"]);
  });

  it("respects the default and explicit limits", () => {
    const news = Array.from({ length: 8 }, (_, i) =>
      n({
        id: i + 1,
        status: "published",
        updatedAt: `2026-04-${String(15 + i).padStart(2, "0")}T10:00:00Z`,
      }),
    );
    expect(renderCard(news).container.querySelectorAll("a")).toHaveLength(5);
    expect(renderCard(news, 2).container.querySelectorAll("a")).toHaveLength(2);
  });

  it("hides deleted news and links each row to its edit route", () => {
    const { container, queryByText, getByText } = renderCard([
      n({ id: 1, status: "deleted", updatedAt: "2026-04-23T10:00:00Z", title: "Trashed" }),
      n({ id: 99, status: "published", updatedAt: "2026-04-22T10:00:00Z", title: "Live" }),
    ]);
    expect(queryByText("Trashed")).toBeNull();
    expect(getByText("Live")).toBeTruthy();
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/admin/news/99");
  });

  it("falls back to '(ohne Titel)' and renders publishAt when present", () => {
    const { getByText } = renderCard([
      n({
        id: 1,
        status: "published",
        updatedAt: "2026-04-20T10:00:00Z",
        publishAt: "2026-05-01T10:00:00Z",
        title: "",
      }),
    ]);
    expect(getByText("(ohne Titel)")).toBeTruthy();
    expect(getByText("01.05.")).toBeTruthy();
  });
});
