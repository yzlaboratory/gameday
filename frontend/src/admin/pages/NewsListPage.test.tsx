import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import NewsListPage from "./NewsListPage";
import { api } from "../api";
import type { News } from "../types";

function n(over: Partial<News> & { id: number }): News {
  return {
    slug: `n-${over.id}`,
    title: `News ${over.id}`,
    tag: "Verein",
    short: "Kurztext",
    longHtml: "",
    blocks: [],
    status: "published",
    publishAt: "2026-04-01T00:00:00Z",
    hero: null,
    createdAt: "2026-04-01T00:00:00Z",
    updatedAt: "2026-04-01T00:00:00Z",
    ...over,
  };
}

const FIXTURE = [
  n({
    id: 1,
    title: "Derbysieg",
    hero: {
      id: 10,
      variants: { "400w": "/media/news/10/400w.webp" },
      mimeType: "image/webp",
    },
  }),
  n({ id: 2, title: "Trainingsauftakt" }),
];

function renderPage() {
  return render(
    <MemoryRouter>
      <NewsListPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.spyOn(api, "get").mockResolvedValue(FIXTURE as unknown as never);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("NewsListPage", () => {
  it("renders published news rows", async () => {
    renderPage();
    await waitFor(() => screen.getByRole("link", { name: "Derbysieg bearbeiten" }));
    expect(screen.getByRole("link", { name: "Trainingsauftakt bearbeiten" })).toBeInTheDocument();
  });

  it("renders the hero thumbnail from available media variants", async () => {
    renderPage();
    const row = await screen.findByRole("link", {
      name: "Derbysieg bearbeiten",
    });
    const img = row.querySelector("img");
    expect(img?.getAttribute("src")).toBe("/media/news/10/400w.webp");
  });

  it("shows an error banner and retries loading", async () => {
    vi.spyOn(api, "get").mockRejectedValueOnce(new Error("Boom"));
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/Boom/);
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    await waitFor(() =>
      screen.getByRole("link", { name: "Derbysieg bearbeiten" }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows an empty state when no news exist", async () => {
    vi.spyOn(api, "get").mockResolvedValueOnce([] as unknown as never);
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("Keine Einträge.")).toBeInTheDocument(),
    );
  });

  it("opens the editor by click and keyboard", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/news"]}>
        <Routes>
          <Route path="/admin/news" element={<NewsListPage />} />
          <Route path="/admin/news/:id" element={<div>Editor offen</div>} />
        </Routes>
      </MemoryRouter>,
    );
    const row = await screen.findByRole("link", { name: "Derbysieg bearbeiten" });
    fireEvent.click(row);
    expect(screen.getByText("Editor offen")).toBeInTheDocument();
    fireEvent.keyDown(row, { key: "Enter" });
    expect(screen.getByText("Editor offen")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("filters rows and shows a no-results message", async () => {
    renderPage();
    await waitFor(() => screen.getByRole("link", { name: "Derbysieg bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Meldungen durchsuchen"), {
      target: { value: "derby" },
    });
    expect(screen.getByRole("link", { name: "Derbysieg bearbeiten" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Trainingsauftakt bearbeiten" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Meldungen durchsuchen"), {
      target: { value: "nichts" },
    });
    expect(screen.getByText('Keine Treffer für „nichts".')).toBeInTheDocument();
  });
});
