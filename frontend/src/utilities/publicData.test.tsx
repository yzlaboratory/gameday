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

const initialData = {
  "/api/news/public": [
    {
      id: 1,
      slug: "sommerfest",
      title: "Sommerfest",
      tag: "Verein",
      short: "Kurztext",
      longHtml: "<p>Langtext</p>",
      publishAt: "2026-08-01T10:00:00.000Z",
      createdAt: "2026-08-01T10:00:00.000Z",
      hero: null,
    },
  ],
  "/api/news/public/sommerfest": {
    id: 1,
    slug: "sommerfest",
    title: "Sommerfest",
    tag: "Verein",
    short: "Kurztext",
    longHtml: "<p>Langtext</p>",
    publishAt: "2026-08-01T10:00:00.000Z",
    createdAt: "2026-08-01T10:00:00.000Z",
    hero: null,
  },
  "/api/sponsors/public": [
    {
      id: 1,
      name: "Sponsor",
      tagline: "Tagline",
      linkUrl: "https://example.test",
      logoHasOwnBackground: false,
      weight: 50,
      displayOrder: 1,
      logo: null,
    },
  ],
  "/api/vorstand/public": [
    {
      id: 1,
      name: "Björn Perius",
      role: "Präsident",
      email: null,
      phone: null,
      portrait: null,
    },
  ],
  "/api/training/public": {
    slots: [
      {
        id: 1,
        group: "Herren",
        day: "Dienstag",
        timeFrom: "19:00",
        timeTo: "20:30",
        trainer: "Trainer",
        phone: "0151 0000",
        visibility: "offen für Gäste",
      },
    ],
    banner: { message: null, updatedAt: null },
  },
  "/api/instagram": [
    {
      media_url: "/api/instagram/media?url=x",
      caption: "Beitrag",
      permalink: "https://www.instagram.com/p/x/",
      timestamp: "2026-12-20T10:00:00+0000",
      media_type: "IMAGE",
      media_product_type: "FEED",
    },
  ],
};

function Probe() {
  const news = usePublicNews();
  const detail = usePublicNewsBySlug("sommerfest");
  const sponsors = usePublicSponsors();
  const vorstand = usePublicVorstand();
  const training = usePublicTraining();
  const instagram = usePublicInstagram();
  return (
    <div
      data-testid="public-data-probe"
      data-ready={String(
        news !== null &&
          detail !== null &&
          sponsors !== null &&
          vorstand !== null &&
          training !== null &&
          instagram !== null,
      )}
      data-news={news?.length ?? "loading"}
      data-detail={detail?.title ?? "loading"}
      data-sponsors={sponsors?.length ?? "loading"}
      data-vorstand={vorstand?.[0]?.name ?? "loading"}
      data-training={training?.slots.length ?? "loading"}
      data-instagram={instagram?.length ?? "loading"}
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

describe("public data hooks", () => {
  it("hydrates from server initial data, then reuses the resolved cache on remount", async () => {
    const meta = document.createElement("meta");
    meta.name = "gameday-initial-data";
    meta.content = JSON.stringify(initialData);
    document.head.appendChild(meta);
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const key = Object.keys(initialData).find((candidate) =>
        url.endsWith(candidate),
      ) as keyof typeof initialData | undefined;
      return {
        ok: Boolean(key),
        status: key ? 200 : 404,
        json: async () => initialData[key!],
      } as Response;
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = render(<Probe />);
    const probe = first.getByTestId("public-data-probe");
    expect(probe.dataset.ready).toBe("true");
    expect(probe.dataset.news).toBe("1");
    expect(probe.dataset.detail).toBe("Sommerfest");
    expect(probe.dataset.sponsors).toBe("1");
    expect(probe.dataset.vorstand).toBe("Björn Perius");
    expect(probe.dataset.training).toBe("1");
    expect(probe.dataset.instagram).toBe("1");

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
    first.unmount();
    meta.remove();

    const second = render(<Probe />);
    const cached = second.getByTestId("public-data-probe");
    expect(cached.dataset.ready).toBe("true");
    expect(cached.dataset.news).toBe("1");
    expect(cached.dataset.detail).toBe("Sommerfest");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
  });
});
