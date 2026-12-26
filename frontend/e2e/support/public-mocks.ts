
import type { Page } from "@playwright/test";

interface MediaPayload {
  id: number;
  variants: Record<string, string>;
  mimeType: string;
}

interface ServerNews {
  id: number;
  slug: string;
  title: string;
  tag: string;
  short: string;
  longHtml: string;
  publishAt: string | null;
  createdAt: string;
  hero: MediaPayload | null;
}

interface ServerSponsor {
  id: number;
  name: string;
  tagline: string | null;
  linkUrl: string;
  cardPalette: "transparent" | "purple" | "warm-neutral" | "cool-neutral";
  logoHasOwnBackground: boolean;
  weight: number;
  logo: MediaPayload | null;
}

interface ServerVorstand {
  id: number;
  name: string;
  role: string;
  email: string | null;
  phone: string | null;
  portrait: MediaPayload | null;
}

const PNG_1x1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function pngMedia(id: number): MediaPayload {
  const url = `data:image/png;base64,${PNG_1x1}`;
  return {
    id,
    variants: {
      svg: url,
      "1600w": url,
      "800w": url,
      "400w": url,
      "320w": url,
      "200w": url,
      "160w": url,
      "640w": url,
      fallbackJpg: url,
    },
    mimeType: "image/png",
  };
}

function makeNews(): ServerNews[] {
  const baseDate = "2026-02-14T10:00:00.000Z";
  const slugs = [
    { slug: "dreikampf2026-02-14", title: "Dreikampf 2026" },
    { slug: "saisonstart-2026", title: "Saisonstart 2026" },
    { slug: "spielbericht-1", title: "Spielbericht 1" },
    { slug: "spielbericht-2", title: "Spielbericht 2" },
    { slug: "jugendcup", title: "Jugendcup" },
    { slug: "vereinsfeier", title: "Vereinsfeier" },
  ];
  return slugs.map((s, i) => ({
    id: i + 1,
    slug: s.slug,
    title: s.title,
    tag: "MANNSCHAFT",
    short: "Kurzbeschreibung — Demo-Inhalt für e2e.",
    longHtml:
      `<p>${s.title} — Long-form Demo-Inhalt für die ${s.slug} Detailseite. Mindestens etwas Text, damit der Body scrollbar wird.</p>`.repeat(
        8,
      ),
    publishAt: baseDate,
    createdAt: baseDate,
    hero: pngMedia(100 + i),
  }));
}

function makeSponsors(): ServerSponsor[] {
  return Array.from({ length: 8 }).map((_, i) => ({
    id: i + 1,
    name: `Sponsor ${i + 1}`,
    tagline: `Demo-Tagline ${i + 1}`,
    linkUrl: "https://example.com",
    cardPalette: "transparent",
    logoHasOwnBackground: false,
    weight: 50 - i,
    logo: pngMedia(200 + i),
  }));
}

function makeVorstand(): ServerVorstand[] {
  return Array.from({ length: 6 }).map((_, i) => ({
    id: i + 1,
    name: `Vorstand ${i + 1}`,
    role: "Demo-Rolle",
    email: `vorstand${i + 1}@example.com`,
    phone: "0151 0000 0000",
    portrait: pngMedia(300 + i),
  }));
}

interface PublicMocksOpts {
  news?: ServerNews[];
  sponsors?: ServerSponsor[];
  vorstand?: ServerVorstand[];
}

export async function mockPublicData(
  page: Page,
  opts: PublicMocksOpts = {},
): Promise<void> {
  const news = opts.news ?? makeNews();
  const sponsors = opts.sponsors ?? makeSponsors();
  const vorstand = opts.vorstand ?? makeVorstand();

  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /<meta name="gameday-initial-data" content="[^"]*" \/>\n?/,
      "",
    );
    await route.fulfill({ response, body });
  });

  await page.route("**/api/news/public", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(news),
    });
  });

  await page.route("**/api/news/public/*", async (route) => {
    const url = new URL(route.request().url());
    const slug = decodeURIComponent(url.pathname.split("/").pop() ?? "");
    const item = news.find((n) => n.slug === slug);
    if (!item) {
      await route.fulfill({ status: 404, body: "" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(item),
    });
  });

  await page.route("**/api/sponsors/public", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(sponsors),
    });
  });

  await page.route("**/api/vorstand/public", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(vorstand),
    });
  });

  await page.route("**/api/training/public", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        slots: [],
        banner: { message: null, updatedAt: "1970-01-01T00:00:00.000Z" },
      }),
    });
  });
  await page.route("**/api/instagram", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    });
  });
  await page.route("**/api/fupa/standings", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    });
  });
  await page.route("**/api/fupa/fixtures", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    });
  });
}
