import { describe, expect, it, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Sidebar from "./Sidebar";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar />
    </MemoryRouter>,
  );
}

describe("Sidebar", () => {
  it("renders both nav section headers", () => {
    const { getByText } = renderAt("/admin/news");
    expect(getByText("Inhalte")).toBeInTheDocument();
    expect(getByText("Konfiguration")).toBeInTheDocument();
  });

  it("renders the club wordmark in the top slot", () => {
    const { getByText } = renderAt("/admin/news");
    expect(getByText("SV Alemannia")).toBeInTheDocument();
    expect(getByText("svthalexweiler.de")).toBeInTheDocument();
  });

  it.each([
    ["/admin/news", "News", true],
    ["/admin/news", "Sponsoren", false],
    ["/admin/media", "Mediathek", true],
    ["/admin/news/42", "News", true],
  ] as const)(
    "at %s marks %s active as %s",
    (path, label, active) => {
      const { getByText } = renderAt(path);
      const link = getByText(label).closest("a")!;
      if (active) expect(link.className).toContain("active");
      else expect(link.className).not.toContain("active");
    },
  );

  it("does not render placeholder navigation entries", () => {
    const { queryByText } = renderAt("/admin/news");
    expect(queryByText("Termine")).toBeNull();
    expect(queryByText("Mitglieder")).toBeNull();
    expect(queryByText("Einstellungen")).toBeNull();
    expect(queryByText("bald")).toBeNull();
  });

  it("links live entries to their admin routes", () => {
    const { getByText } = renderAt("/admin");
    const dashboard = getByText("Übersicht").closest("a") as HTMLAnchorElement;
    const news = getByText("News").closest("a") as HTMLAnchorElement;
    const media = getByText("Mediathek").closest("a") as HTMLAnchorElement;
    const sponsors = getByText("Sponsoren").closest("a") as HTMLAnchorElement;
    const admins = getByText("Administratoren").closest(
      "a",
    ) as HTMLAnchorElement;
    const publicPreview = getByText("Website-Vorschau").closest(
      "a",
    ) as HTMLAnchorElement;
    expect(dashboard.getAttribute("href")).toBe("/admin");
    expect(news.getAttribute("href")).toBe("/admin/news");
    expect(media.getAttribute("href")).toBe("/admin/media");
    expect(sponsors.getAttribute("href")).toBe("/admin/sponsors");
    expect(admins.getAttribute("href")).toBe("/admin/admins");
    expect(publicPreview.getAttribute("href")).toBe("/admin/public");
  });

  it("opens the mobile drawer with a backdrop and close controls", () => {
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={["/admin/news"]}>
        <Sidebar open onClose={onClose} />
      </MemoryRouter>,
    );
    const backdrop = document.querySelector(
      'button[aria-label="Navigation schließen"].fixed',
    ) as HTMLButtonElement;
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
    const closeButtons = document.querySelectorAll(
      'button[aria-label="Navigation schließen"]',
    );
    expect(closeButtons).toHaveLength(2);
  });

  it("marks Übersicht active only at /admin (strict, not prefix)", () => {
    const onDash = renderAt("/admin");
    const dashLink = onDash.getByText("Übersicht").closest("a")!;
    expect(dashLink.className).toContain("active");
    onDash.unmount();

    const onNews = renderAt("/admin/news");
    const dashLink2 = onNews.getByText("Übersicht").closest("a")!;
    expect(dashLink2.className).not.toContain("active");
  });
});
