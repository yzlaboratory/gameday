import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminsPage from "./AdminsPage";
import { api, ApiError } from "../api";
import { ToastProvider } from "../ui";

vi.mock("../AuthContext", () => ({
  useAuth: () => ({
    admin: { id: 99, email: "viewer@example.org" },
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const ROWS = [
  {
    id: 1,
    email: "admin@example.org",
    must_change_password: 0,
    created_at: "2026-01-01T00:00:00Z",
  },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AdminsPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.spyOn(api, "get").mockImplementation(async (path: string) => {
    if (path === "/api/auth/config") return { oidc: false } as never;
    return ROWS as unknown as never;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AdminsPage", () => {
  it("lists administrators and copies an issued reset link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    vi.spyOn(api, "post").mockResolvedValue({ token: "tok-123" } as never);
    renderPage();
    await waitFor(() => screen.getByText("admin@example.org"));
    fireEvent.click(screen.getByRole("button", { name: "Reset-Link ausstellen" }));
    await waitFor(() =>
      screen.getByText(/Einmalig verwendbarer Reset-Link/),
    );
    fireEvent.click(screen.getByTestId("admins-copy-reset"));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).toContain("/admin/reset?token=tok-123");
    expect(await screen.findByText("Kopiert")).toBeInTheDocument();
  });

  it("reports clipboard failures without crashing", async () => {
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("denied")),
      },
    });
    vi.spyOn(api, "post").mockResolvedValue({ token: "tok-456" } as never);
    renderPage();
    await waitFor(() => screen.getByText("admin@example.org"));
    fireEvent.click(screen.getByRole("button", { name: "Reset-Link ausstellen" }));
    await waitFor(() => screen.getByTestId("admins-copy-reset"));
    fireEvent.click(screen.getByTestId("admins-copy-reset"));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Kopieren nicht möglich."),
    );
  });

  it("shows an error banner and retries loading", async () => {
    vi.spyOn(api, "get").mockRejectedValueOnce(new Error("Boom"));
    renderPage();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/Boom/);
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    await waitFor(() => screen.getByText("admin@example.org"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("surfaces API errors when creating or resetting an admin", async () => {
    vi.spyOn(api, "post").mockRejectedValue(
      new ApiError(400, { message: "E-Mail existiert bereits." }),
    );
    renderPage();
    await waitFor(() => screen.getByText("admin@example.org"));
    fireEvent.click(screen.getByRole("button", { name: "Reset-Link ausstellen" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("E-Mail existiert bereits."),
    );
    const email = document.querySelector("form input[type=email]") as HTMLInputElement;
    const password = document.querySelector("form input[type=password]") as HTMLInputElement;
    fireEvent.change(email, { target: { value: "neu@example.org" } });
    fireEvent.change(password, { target: { value: "Q7vT2mN9xLp4-Wq8" } });
    fireEvent.click(screen.getByRole("button", { name: "Administrator anlegen" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("E-Mail existiert bereits."),
    );
  });

  it("creates a new administrator and refreshes the list", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ id: 2 } as never);
    renderPage();
    await waitFor(() => screen.getByText("admin@example.org"));
    const email = document.querySelector("form input[type=email]") as HTMLInputElement;
    const password = document.querySelector("form input[type=password]") as HTMLInputElement;
    fireEvent.change(email, { target: { value: "neu@example.org" } });
    fireEvent.change(password, { target: { value: "Q7vT2mN9xLp4-Wq8" } });
    fireEvent.click(screen.getByRole("button", { name: "Administrator anlegen" }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(email.value).toBe("");
    expect(password.value).toBe("");
  });

  it("handles a non-ApiError failure while issuing a reset link", async () => {
    vi.spyOn(api, "post").mockRejectedValue(new Error("offline"));
    renderPage();
    await waitFor(() => screen.getByText("admin@example.org"));
    fireEvent.click(screen.getByRole("button", { name: "Reset-Link ausstellen" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Fehler"));
  });
});
