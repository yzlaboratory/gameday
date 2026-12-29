import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SponsorListPage from "./SponsorListPage";
import { api } from "../api";
import type { Sponsor } from "../types";

function s(over: Partial<Sponsor> & { id: number }): Sponsor {
  return {
    name: `Sponsor ${over.id}`,
    tagline: null,
    linkUrl: "",
    logoHasOwnBackground: false,
    cardPalette: "transparent",
    weight: 10,
    status: "active",
    activeFrom: null,
    activeUntil: null,
    notes: null,
    displayOrder: 0,
    logo: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...over,
  };
}

const FIXTURE = [
  s({ id: 1, name: "Allianz", status: "active" }),
  s({ id: 2, name: "Alt GmbH", status: "archived" }),
];

function renderPage() {
  return render(
    <MemoryRouter>
      <SponsorListPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.spyOn(api, "get").mockResolvedValue(FIXTURE as unknown as never);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SponsorListPage", () => {
  it("renders active and archived sponsors with weight distribution", async () => {
    renderPage();
    await waitFor(() => screen.getByRole("link", { name: "Allianz bearbeiten" }));
    expect(screen.getByRole("link", { name: "Alt GmbH bearbeiten" })).toBeInTheDocument();
    expect(screen.getByText("1 aktiv")).toBeInTheDocument();
  });

  it("shows an error banner and retries loading", async () => {
    vi.spyOn(api, "get").mockRejectedValueOnce(new Error("Boom"));
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/Boom/);
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    await waitFor(() =>
      screen.getByRole("link", { name: "Allianz bearbeiten" }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("archives an active sponsor through the API", async () => {
    const patch = vi.spyOn(api, "patch").mockResolvedValue(undefined as never);
    renderPage();
    await waitFor(() => screen.getByRole("button", { name: "Archivieren" }));
    fireEvent.click(screen.getByRole("button", { name: "Archivieren" }));
    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith("/api/sponsors/1", {
        status: "archived",
      }),
    );
  });

  it("reactivates an archived sponsor through the API", async () => {
    const patch = vi.spyOn(api, "patch").mockResolvedValue(undefined as never);
    renderPage();
    await waitFor(() => screen.getByRole("button", { name: "Reaktivieren" }));
    fireEvent.click(screen.getByRole("button", { name: "Reaktivieren" }));
    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith("/api/sponsors/2", { status: "active" }),
    );
  });

  it("does not offer a paused filter or pause action", async () => {
    renderPage();
    await waitFor(() => screen.getByRole("link", { name: "Allianz bearbeiten" }));
    expect(screen.queryByRole("button", { name: /Pausiert/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Pausieren" })).toBeNull();
  });

  it("deletes an archived sponsor after centered confirmation", async () => {
    const del = vi.spyOn(api, "delete").mockResolvedValue(undefined as never);
    renderPage();
    await waitFor(() =>
      screen.getByRole("button", { name: "Endgültig löschen" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Endgültig löschen" }));
    const dialog = screen.getByText("Sponsor löschen").closest("dialog") as HTMLElement;
    fireEvent.click(within(dialog).getByRole("button", { name: "Löschen" }));
    await waitFor(() =>
      expect(del).toHaveBeenCalledWith("/api/sponsors/2"),
    );
  });

  it("filters sponsors by search query", async () => {
    renderPage();
    await waitFor(() => screen.getByRole("link", { name: "Allianz bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Sponsoren durchsuchen"), {
      target: { value: "allianz" },
    });
    expect(screen.getByRole("link", { name: "Allianz bearbeiten" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Alt GmbH bearbeiten" })).toBeNull();
  });
});
