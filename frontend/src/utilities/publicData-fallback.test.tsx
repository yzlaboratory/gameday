import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import {
  usePublicNews,
  usePublicInstagram,
  usePublicNewsBySlug,
  usePublicSponsors,
  usePublicTraining,
  usePublicVorstand,
} from "./publicData";

function Probe() {
  const news = usePublicNews();
  const detail = usePublicNewsBySlug("missing");
  const sponsors = usePublicSponsors();
  const vorstand = usePublicVorstand();
  const training = usePublicTraining();
  const instagram = usePublicInstagram();
  return (
    <div
      data-testid="fallback-probe"
      data-news={news === null ? "loading" : news.length}
      data-detail={
        detail === undefined ? "undefined" : detail === null ? "null" : detail.title
      }
      data-sponsors={sponsors === null ? "loading" : sponsors.length}
      data-vorstand={vorstand === null ? "loading" : vorstand.length}
      data-training={training === null ? "loading" : training.slots.length}
      data-instagram={instagram === null ? "loading" : instagram.length}
    />
  );
}

afterEach(() => {
  cleanup();
  document.head
    .querySelectorAll('meta[name="gameday-initial-data"]')
    .forEach((node) => node.remove());
  vi.restoreAllMocks();
});

describe("public data fallbacks", () => {
  it("ignores malformed initial data and falls back cleanly when requests fail", async () => {
    const meta = document.createElement("meta");
    meta.name = "gameday-initial-data";
    meta.content = "{not-json";
    document.head.appendChild(meta);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      })),
    );

    const { getByTestId } = render(<Probe />);
    const probe = getByTestId("fallback-probe");
    expect(probe.dataset.news).toBe("loading");
    expect(probe.dataset.detail).toBe("undefined");
    await waitFor(() => {
      expect(probe.dataset.news).toBe("0");
      expect(probe.dataset.detail).toBe("null");
      expect(probe.dataset.sponsors).toBe("0");
      expect(probe.dataset.vorstand).toBe("0");
      expect(probe.dataset.training).toBe("0");
    });
  });

  it("ignores valid initial data that has no entry for a requested URL", async () => {
    const meta = document.createElement("meta");
    meta.name = "gameday-initial-data";
    meta.content = "{}";
    document.head.appendChild(meta);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      })),
    );

    const { getByTestId } = render(<Probe />);
    const probe = getByTestId("fallback-probe");
    expect(probe.dataset.news).toBe("loading");
    await waitFor(() => {
      expect(probe.dataset.news).toBe("0");
      expect(probe.dataset.sponsors).toBe("0");
      expect(probe.dataset.vorstand).toBe("0");
      expect(probe.dataset.training).toBe("0");
    });
  });

  it("starts from loading without initial data and falls back when requests fail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      })),
    );

    const { getByTestId } = render(<Probe />);
    const probe = getByTestId("fallback-probe");
    expect(probe.dataset.news).toBe("loading");
    await waitFor(() => {
      expect(probe.dataset.news).toBe("0");
      expect(probe.dataset.training).toBe("0");
    });
  });

  it("normalizes a training initial payload with missing fields", async () => {
    const meta = document.createElement("meta");
    meta.name = "gameday-initial-data";
    meta.content = JSON.stringify({ "/api/training/public": {} });
    document.head.appendChild(meta);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      })),
    );

    const { getByTestId } = render(<Probe />);
    const probe = getByTestId("fallback-probe");
    expect(probe.dataset.training).toBe("0");
    await waitFor(() => expect(probe.dataset.news).toBe("0"));
  });
});
