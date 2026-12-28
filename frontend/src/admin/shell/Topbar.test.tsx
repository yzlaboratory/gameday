import { describe, expect, it, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import Topbar from "./Topbar";

const { loggedOut } = vi.hoisted(() => ({
  loggedOut: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../AuthContext", () => ({
  useAuth: () => ({
    admin: { id: 1, email: "eva.schmidt@example.com" },
    logout: loggedOut,
    login: vi.fn(),
    refresh: vi.fn(),
    loading: false,
  }),
}));

function Wrapper({
  children,
  path = "/admin/news",
}: {
  children: ReactNode;
  path?: string;
}) {
  return <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>;
}

describe("Topbar", () => {
  it("renders breadcrumbs for the current route", () => {
    const { getByLabelText } = render(
      <Wrapper path="/admin/news/42">
        <Topbar />
      </Wrapper>,
    );
    const crumbsNode = getByLabelText("Breadcrumb");
    expect(crumbsNode.textContent).toContain("SV Alemannia");
    expect(crumbsNode.textContent).toContain("News");
    expect(crumbsNode.textContent).toContain("Bearbeiten");
  });

  it("does not render non-functional search or notification controls", () => {
    const { queryByPlaceholderText, queryByText, queryByLabelText } = render(
      <Wrapper>
        <Topbar />
      </Wrapper>,
    );
    expect(queryByPlaceholderText("Suchen…")).toBeNull();
    expect(queryByText("⌘K")).toBeNull();
    expect(queryByLabelText("Benachrichtigungen")).toBeNull();
  });

  it("renders a link to the public website in a new tab", () => {
    const { getByText } = render(
      <Wrapper>
        <Topbar />
      </Wrapper>,
    );
    const link = getByText("Website ansehen").closest("a") as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("/");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("renders a mobile menu trigger that toggles the navigation", () => {
    const onToggleNav = vi.fn();
    const { getByRole } = render(
      <Wrapper>
        <Topbar onToggleNav={onToggleNav} />
      </Wrapper>,
    );
    const button = getByRole("button", { name: "Navigation öffnen" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(onToggleNav).toHaveBeenCalledTimes(1);
  });

  it("reflects open navigation state on the trigger", () => {
    const { getByRole } = render(
      <Wrapper>
        <Topbar navOpen />
      </Wrapper>,
    );
    const button = getByRole("button", { name: "Navigation schließen" });
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  it("derives initials from the admin email local-part", () => {
    const { container } = render(
      <Wrapper>
        <Topbar />
      </Wrapper>,
    );
    expect(container.textContent).toContain("ES");
  });

  it("invokes logout when the sign-out button is clicked", async () => {
    loggedOut.mockClear();
    const { getByText } = render(
      <Wrapper>
        <Topbar />
      </Wrapper>,
    );
    fireEvent.click(getByText("Abmelden"));
    expect(loggedOut).toHaveBeenCalledTimes(1);
  });
});
