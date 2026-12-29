import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MediaListPage from "./MediaListPage";
import { api, ApiError } from "../api";
import type { Media } from "../types";

function m(over: Partial<Media> & { id: number; kind?: Media["kind"] }): Media {
  return {
    variants: { "400w": `/media/x/${over.id}/400w.webp` },
    mimeType: "image/webp",
    kind: "news",
    filename: `photo-${over.id}.webp`,
    uploadedAt: "2025-01-01T00:00:00.000Z",
    uploadedBy: "admin@example.org",
    ...over,
  } as Media;
}

function renderPage() {
  return render(
    <MemoryRouter>
      <MediaListPage />
    </MemoryRouter>,
  );
}

const FIXTURE: Media[] = [
  m({
    id: 1,
    kind: "news",
    filename: "training-camp.webp",
    uploadedAt: "2025-03-01T00:00:00.000Z",
  }),
  m({
    id: 2,
    kind: "sponsor",
    filename: "acme-logo.svg",
    mimeType: "image/svg+xml",
    variants: { svg: "/media/sponsors/2/logo.svg" },
  }),
  m({
    id: 3,
    kind: "vorstand",
    filename: "marta.webp",
    variants: { "160w": "/media/vorstand/3/160.webp" },
  }),
];

beforeEach(() => {
  vi.spyOn(api, "get").mockImplementation(async (path: string) => {
    if (path === "/api/media") return FIXTURE as unknown as never;
    throw new Error(`unexpected fetch: ${path}`);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("MediaListPage — happy path", () => {
  it("shows a loading state, then renders every media row in list view by default", async () => {
    renderPage();
    expect(screen.getByTestId("media-loading")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("media-row-1")).toBeInTheDocument();
    });
    expect(screen.getByTestId("media-row-2")).toBeInTheDocument();
    expect(screen.getByTestId("media-row-3")).toBeInTheDocument();
    expect(screen.queryByTestId("media-grid")).toBeNull();
  });

  it("shows kind-breakdown KPIs", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    const values = screen.getAllByText(/^\d+$/).map((el) => el.textContent);
    expect(values).toEqual(["3", "1", "1", "1"]);
  });

  it("switches to grid view and back to list", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.click(screen.getByTestId("view-toggle-grid"));
    expect(screen.getByTestId("media-grid")).toBeInTheDocument();
    expect(screen.getByTestId("media-cell-1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("view-toggle-list"));
    expect(screen.queryByTestId("media-grid")).toBeNull();
    expect(screen.getByTestId("media-row-1")).toBeInTheDocument();
  });

  it("filters by kind pill", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.click(screen.getByTestId("kind-sponsor"));
    expect(screen.queryByTestId("media-row-1")).toBeNull();
    expect(screen.getByTestId("media-row-2")).toBeInTheDocument();
    expect(screen.queryByTestId("media-row-3")).toBeNull();
  });

  it("searches by filename", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.change(screen.getByTestId("media-search"), {
      target: { value: "marta" },
    });
    expect(screen.queryByTestId("media-row-1")).toBeNull();
    expect(screen.queryByTestId("media-row-2")).toBeNull();
    expect(screen.getByTestId("media-row-3")).toBeInTheDocument();
  });

  it("searches by mime label so 'svg' locates the sponsor logo", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.change(screen.getByTestId("media-search"), {
      target: { value: "SVG" },
    });
    expect(screen.getByTestId("media-row-2")).toBeInTheDocument();
    expect(screen.queryByTestId("media-row-1")).toBeNull();
  });

  it("shows a 'no matches' message when the filter hides everything", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.change(screen.getByTestId("media-search"), {
      target: { value: "absolutely-nothing-matches" },
    });
    expect(screen.getByText("Keine Treffer")).toBeInTheDocument();
  });
});

describe("MediaListPage — selection and detail panel", () => {
  it("starts with the 'keine Auswahl' placeholder and reveals the detail card on click", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    expect(screen.getByTestId("media-detail-empty")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("media-row-1"));
    expect(screen.queryByTestId("media-detail-empty")).toBeNull();
    expect(screen.getByTestId("media-detail-name")).toHaveTextContent(
      "training-camp.webp",
    );
  });

  it("swaps the preview when a different cell is clicked", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.click(screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-row-2"));
    expect(screen.getByTestId("media-detail-name")).toHaveTextContent(
      "acme-logo.svg",
    );
  });

  it("clears the selection when a kind filter hides the selected row", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-row-1"));
    expect(screen.getByTestId("media-detail")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("kind-sponsor"));
    expect(screen.queryByTestId("media-row-1")).toBeNull();
    expect(screen.getByTestId("media-detail-empty")).toBeInTheDocument();
  });

  it("keeps the selection if the selected row is still visible after filtering", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-2"));
    fireEvent.click(screen.getByTestId("media-row-2"));

    fireEvent.click(screen.getByTestId("kind-sponsor"));
    expect(screen.getByTestId("media-detail-name")).toHaveTextContent(
      "acme-logo.svg",
    );
  });
});

describe("MediaListPage — delete", () => {
  it("calls DELETE and removes the row after confirmation", async () => {
    const spy = vi
      .spyOn(api, "delete")
      .mockResolvedValue(undefined as unknown as never);

    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-row-1"));

    fireEvent.click(screen.getByTestId("media-detail-delete"));
    const dialog = screen.getByText("Medium löschen").closest("dialog") as HTMLElement;
    expect(dialog).not.toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Löschen" }));
    await waitFor(() => expect(spy).toHaveBeenCalledWith("/api/media/1"));
    await waitFor(() => {
      expect(screen.queryByTestId("media-row-1")).toBeNull();
    });
    expect(screen.getByTestId("media-detail-empty")).toBeInTheDocument();
  });

  it("shows blocking references when the server responds 409", async () => {
    vi.spyOn(api, "delete").mockRejectedValue(
      new ApiError(409, {
        code: "in_use",
        message: "Medium ist noch verknüpft.",
        references: [{ kind: "news", id: 42, label: "Jugendturnier" }],
      }),
    );

    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-detail-delete"));
    const dialog = screen.getByText("Medium löschen").closest("dialog") as HTMLElement;
    fireEvent.click(within(dialog).getByRole("button", { name: "Löschen" }));

    const refs = await screen.findByTestId("media-detail-refs");
    expect(refs).toHaveTextContent("Jugendturnier");
    expect(screen.getByTestId("media-row-1")).toBeInTheDocument();
  });

  it("cancels the delete confirmation without calling the API", async () => {
    const spy = vi.spyOn(api, "delete");
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-detail-delete"));
    const dialog = screen.getByText("Medium löschen").closest("dialog") as HTMLElement;
    fireEvent.click(within(dialog).getByRole("button", { name: "Abbrechen" }));
    await waitFor(() =>
      expect(screen.queryByText("Medium löschen")).toBeNull(),
    );
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("MediaListPage — upload", () => {
  it("opens the upload dialog from the toolbar button and from the grid tile", async () => {
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.click(screen.getByTestId("media-upload-open"));
    expect(screen.getByTestId("media-upload-dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("upload-cancel"));
    expect(screen.queryByTestId("media-upload-dialog")).toBeNull();

    fireEvent.click(screen.getByTestId("view-toggle-grid"));
    fireEvent.click(screen.getByTestId("media-upload-tile"));
    expect(screen.getByTestId("media-upload-dialog")).toBeInTheDocument();
  });

  it("uploads a file and prepends the returned media to the list", async () => {
    const newMedia: Media = {
      id: 99,
      kind: "news",
      variants: { "400w": "/media/news/99/400w.webp" },
      mimeType: "image/webp",
      filename: "fresh.webp",
      uploadedAt: "2025-04-23T09:00:00.000Z",
      uploadedBy: "admin@example.org",
    };
    const uploadSpy = vi
      .spyOn(api, "upload")
      .mockResolvedValue(newMedia as unknown as never);

    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.click(screen.getByTestId("media-upload-open"));
    const file = new File(["content"], "fresh.webp", { type: "image/webp" });
    fireEvent.change(screen.getByTestId("upload-file"), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByTestId("upload-submit"));

    await waitFor(() => expect(uploadSpy).toHaveBeenCalledTimes(1));
    const [path, form] = uploadSpy.mock.calls[0];
    expect(path).toBe("/api/media");
    expect((form as FormData).get("kind")).toBe("news");
    expect((form as FormData).get("file")).toBeInstanceOf(File);

    await waitFor(() => screen.getByTestId("media-row-99"));
    expect(screen.queryByTestId("media-upload-dialog")).toBeNull();
    expect(screen.getByTestId("media-detail-name")).toHaveTextContent(
      "fresh.webp",
    );
  });

  it("uses the selected kind when uploading a sponsor logo", async () => {
    const newMedia: Media = {
      id: 100,
      kind: "sponsor",
      variants: { "200w": "/media/sponsors/100/200w.webp" },
      mimeType: "image/png",
      filename: "new-logo.png",
      uploadedAt: "2025-04-23T10:00:00.000Z",
      uploadedBy: "admin@example.org",
    };
    const uploadSpy = vi
      .spyOn(api, "upload")
      .mockResolvedValue(newMedia as unknown as never);

    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));

    fireEvent.click(screen.getByTestId("media-upload-open"));
    fireEvent.click(screen.getByTestId("upload-kind-sponsor"));
    const file = new File(["x"], "new-logo.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("upload-file"), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByTestId("upload-submit"));

    await waitFor(() => expect(uploadSpy).toHaveBeenCalledTimes(1));
    const [, form] = uploadSpy.mock.calls[0];
    expect((form as FormData).get("kind")).toBe("sponsor");
  });

  it("surfaces server rejection (too-large) without closing the dialog", async () => {
    vi.spyOn(api, "upload").mockRejectedValue(
      new ApiError(413, {
        code: "too_large",
        message: "Datei überschreitet die Größenbeschränkung.",
      }),
    );

    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-upload-open"));
    fireEvent.change(screen.getByTestId("upload-file"), {
      target: {
        files: [new File(["x"], "huge.webp", { type: "image/webp" })],
      },
    });
    fireEvent.click(screen.getByTestId("upload-submit"));

    await screen.findByText(/Größenbeschränkung/);
    expect(screen.getByTestId("media-upload-dialog")).toBeInTheDocument();
  });

  it("blocks submission when no file is chosen", async () => {
    const spy = vi.spyOn(api, "upload");
    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-upload-open"));
    const submit = screen.getByTestId("upload-submit") as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("MediaListPage — copy link", () => {
  it("copies the largest variant URL to the clipboard", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    renderPage();
    await waitFor(() => screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-row-1"));
    fireEvent.click(screen.getByTestId("media-detail-copy"));

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining("/media/x/1/400w.webp"),
      ),
    );
  });
});

describe("MediaListPage — unhappy paths", () => {
  it("shows an error banner and stays functional when the fetch fails", async () => {
    vi.spyOn(api, "get").mockRejectedValueOnce(new Error("Boom"));
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Boom/);
    });
    expect(screen.getByText("Leer")).toBeInTheDocument();
  });

  it("retries the fetch from the error banner", async () => {
    vi.spyOn(api, "get")
      .mockRejectedValueOnce(new Error("Boom"))
      .mockResolvedValueOnce(FIXTURE as unknown as never);
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/Boom/);
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    await waitFor(() => expect(screen.getByTestId("media-row-1")).toBeInTheDocument());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the empty state with onboarding copy when no media exist", async () => {
    vi.spyOn(api, "get").mockResolvedValueOnce([] as unknown as never);
    renderPage();
    await waitFor(() => screen.getByText("Leer"));
    expect(
      screen.getByText(/Noch keine Medien in der Mediathek/i),
    ).toBeInTheDocument();
  });
});
