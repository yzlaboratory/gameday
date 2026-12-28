import type { Page } from "@playwright/test";
import { test, expect } from "./support/fixtures";
import { mockPublicData } from "./support/public-mocks";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const sponsors = [
  {
    id: 1,
    name: "Beerdigunsinstitut Rack",
    tagline: "Tradition seit 20 Jahren",
    linkUrl: "https://example.test/1",
    cardPalette: "transparent" as const,
    logoHasOwnBackground: false,
    weight: 50,
    displayOrder: 1,
    logo: { id: 1, variants: { "400w": PNG }, mimeType: "image/png" },
  },
  {
    id: 2,
    name: "Zimmer & Schu Gmbh",
    tagline: "Ihr kompetenter Auto-Service",
    linkUrl: "https://example.test/2",
    cardPalette: "transparent" as const,
    logoHasOwnBackground: false,
    weight: 50,
    displayOrder: 2,
    logo: { id: 2, variants: { "400w": PNG }, mimeType: "image/png" },
  },
  {
    id: 3,
    name: "Reis & Wilhelm",
    tagline: "Fliesenleger in der 3. Generation",
    linkUrl: "https://example.test/3",
    cardPalette: "transparent" as const,
    logoHasOwnBackground: false,
    weight: 50,
    displayOrder: 3,
    logo: { id: 3, variants: { "400w": PNG }, mimeType: "image/png" },
  },
  {
    id: 4,
    name: "Obbo",
    tagline: null,
    linkUrl: "https://example.test/4",
    cardPalette: "transparent" as const,
    logoHasOwnBackground: false,
    weight: 50,
    displayOrder: 4,
    logo: { id: 4, variants: { "400w": PNG }, mimeType: "image/png" },
  },
];

const newsItems = Array.from({ length: 6 }).map((_, index) => ({
  id: index + 1,
  slug: `meldung-${index + 1}`,
  title: `Meldung ${index + 1} mit einem längeren Titel`,
  tag: "MANNSCHAFT",
  short:
    "Ein längerer Kurztext für die Karte, der auf drei Zeilen begrenzt wird und die Kartenhöhe stabil hält.",
  longHtml: `<p>Langtext ${index + 1}</p>`,
  publishAt: "2026-02-14T10:00:00.000Z",
  createdAt: "2026-02-14T10:00:00.000Z",
  hero: {
    id: 100 + index,
    variants: { "800w": PNG, "400w": PNG, "1600w": PNG },
    mimeType: "image/png",
  },
}));

const standingsPayload = {
  fetchedAt: "2026-12-21T10:00:00.000Z",
  competition: {
    slug: "bezirksliga-ill",
    name: "Bezirksliga Ill/Theel",
    season: "26/27",
  },
  standings: Array.from({ length: 16 }).map((_, index) => ({
    rank: index + 1,
    matches: 17,
    wins: 10,
    draws: 3,
    defeats: 4,
    goalsFor: 34,
    goalsAgainst: 20,
    goalDifference: 14,
    points: 33,
    penaltyPoints: 0,
    team: {
      slug: `team-${index + 1}`,
      name: `Team ${index + 1}`,
      shortName: `T${index + 1}`,
      logo: PNG,
    },
    isOwnClub: index === 12,
  })),
};

const vorstand = Array.from({ length: 6 }).map((_, index) => ({
  id: index + 1,
  name: `Vorstand ${index + 1}`,
  role: "Demo-Rolle",
  email: `vorstand${index + 1}@example.com`,
  phone: "0151 0000 0000",
  portrait: null,
}));

async function stripInitialDataOnDocuments(page: Page) {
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
}

async function holdPublicApis(page: Page) {
  const releaseSponsors = deferred();
  const releaseStandings = deferred();
  const releaseNews = deferred();
  const releaseInstagram = deferred();
  await stripInitialDataOnDocuments(page);
  await mockPublicData(page, { sponsors, news: newsItems });
  await page.route("**/api/sponsors/public", async (route) => {
    await releaseSponsors.promise;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(sponsors),
    });
  });
  await page.route("**/api/fupa/standings", async (route) => {
    await releaseStandings.promise;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(standingsPayload),
    });
  });
  await page.route("**/api/news/public", async (route) => {
    await releaseNews.promise;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(newsItems),
    });
  });
  await page.route("**/api/instagram", async (route) => {
    await releaseInstagram.promise;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    });
  });
  return {
    releaseSponsors,
    releaseStandings,
    releaseNews,
    releaseInstagram,
  };
}

test.describe("layout stability", () => {
  for (const width of [320, 768]) {
    test(`partner rail keeps its height across loading at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const gates = await holdPublicApis(page);
      await page.goto("/");
      const partners = page.locator(".partners");
      await expect(partners.locator(".skeleton").first()).toBeVisible();
      const before = await partners.boundingBox();
      gates.releaseSponsors.resolve();
      await expect(partners.locator(".partnercard").first()).toBeVisible();
      const after = await partners.boundingBox();
      expect(Math.abs(after!.height - before!.height)).toBeLessThanOrEqual(1);
    });
  }

  test("standings skeleton matches loaded layout at 430px", async ({ page }) => {
    await page.setViewportSize({ width: 430, height: 932 });
    const gates = await holdPublicApis(page);
    await page.goto("/");
    const section = page.locator(".leaguestandings");
    await expect(section.locator("tbody tr")).toHaveCount(5);
    const before = await section.boundingBox();
    gates.releaseStandings.resolve();
    await expect(section.locator(".leaguetable")).toBeVisible();
    await expect(section.locator("tbody tr")).toHaveCount(5);
    const after = await section.boundingBox();
    expect(Math.abs(after!.height - before!.height)).toBeLessThanOrEqual(1);
  });

  for (const width of [390, 640]) {
    test(`latest news and socials keep their height across loading at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const gates = await holdPublicApis(page);
      await page.goto("/news");
      const latestNews = page.locator(".latest-news");
      const socials = page.locator(".socials");
      await expect(latestNews.locator(".skeleton").first()).toBeVisible();
      await expect(socials.getByText("Folge uns auf Instagram")).toBeVisible();
      const newsBefore = await latestNews.boundingBox();
      const socialsBefore = await socials.boundingBox();
      gates.releaseNews.resolve();
      gates.releaseInstagram.resolve();
      await expect(
        latestNews.locator(".newscardcontainer").first(),
      ).toBeVisible();
      await expect(page.locator(".news .newscardcontainer").first()).toBeVisible();
      const newsAfter = await latestNews.boundingBox();
      const socialsAfter = await socials.boundingBox();
      expect(Math.abs(newsAfter!.height - newsBefore!.height)).toBeLessThanOrEqual(1);
      expect(
        Math.abs(socialsAfter!.height - socialsBefore!.height),
      ).toBeLessThanOrEqual(1);
    });
  }

  test("news detail renders a skeleton article and footer while loading", async ({
    page,
  }) => {
    await stripInitialDataOnDocuments(page);
    const gate = deferred();
    const articleResponse = await page.request.get(
      "/api/news/public/sommerfest-rueckblick",
    );
    const articleBody = await articleResponse.text();
    await page.route("**/api/news/public/*", async (route) => {
      await gate.promise;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: articleBody,
      });
    });
    await page.goto("/news/sommerfest-rueckblick");
    await expect(page.getByTestId("news-detail-skeleton")).toBeVisible();
    await expect(page.locator("footer")).toBeAttached();
    const skeletonBox = await page.getByTestId("news-detail-skeleton").boundingBox();
    expect(skeletonBox!.height).toBeGreaterThan(400);
    gate.resolve();
    await expect(page.locator("article h1").first()).toBeVisible();
    await expect(page.getByTestId("news-detail-skeleton")).toHaveCount(0);
    await expect(page.locator("footer")).toBeAttached();
  });

  test("training page keeps its server-rendered slots and footer when its API fails", async ({
    page,
  }) => {
    await page.route("**/api/training/public", (route) => route.abort());
    await page.goto("/training");
    await expect(page.locator(".trainingslot").first()).toBeVisible();
    await expect(page.locator("footer")).toBeAttached();
  });

  test("homepage keeps server-rendered training slots when its API fails", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route("**/api/training/public", (route) => route.abort());
    await page.goto("/");
    await expect(page.locator(".trainingsection .trainingslot").first()).toBeVisible();
  });

  test("standings are reused from cache without a skeleton on return navigation", async ({
    page,
  }) => {
    let requests = 0;
    await stripInitialDataOnDocuments(page);
    await mockPublicData(page);
    await page.route("**/api/fupa/standings", async (route) => {
      requests += 1;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(standingsPayload),
      });
    });
    await page.goto("/");
    await expect(page.locator(".leaguetable tbody tr")).toHaveCount(5);
    expect(requests).toBe(1);
    await page.locator("header a[href='/spiele']").first().click();
    await expect(page).toHaveURL(/\/spiele$/);
    await page.locator("header a[href='/']").first().click();
    await expect(page.locator(".leaguetable tbody tr")).toHaveCount(5);
    await expect(page.locator(".leaguestandings .skeleton")).toHaveCount(0);
    expect(requests).toBe(1);
  });

  test("standings request failure falls back to the empty table state", async ({
    page,
  }) => {
    await stripInitialDataOnDocuments(page);
    await page.route("**/api/fupa/standings", (route) =>
      route.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
    );
    await page.goto("/");
    await expect(
      page.getByText("Die Tabelle ist derzeit nicht verfügbar."),
    ).toBeVisible();
  });

  test("socials keeps the follow card when the Instagram request fails", async ({
    page,
  }) => {
    await page.route("**/api/instagram", (route) =>
      route.fulfill({ status: 500, body: "{}" }),
    );
    await page.goto("/news");
    await expect(page.getByText("Folge uns auf Instagram")).toBeVisible();
  });

  test("socials renders the feed cards when Instagram returns posts", async ({
    page,
  }) => {
    await page.route("**/api/instagram", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            media_url: PNG,
            caption: "Bild",
            permalink: "https://www.instagram.com/p/mock-image/",
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "IMAGE",
            media_product_type: "FEED",
          },
          {
            media_url: PNG,
            caption: "Video",
            permalink: "https://www.instagram.com/p/mock-video/",
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "VIDEO",
            media_product_type: "FEED",
          },
          {
            media_url: PNG,
            caption: "Karussell",
            permalink: "https://www.instagram.com/p/mock-carousel/",
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "CAROUSEL_ALBUM",
            media_product_type: "FEED",
            children: {
              data: [
                { media_url: PNG, media_type: "IMAGE" },
                { media_url: PNG, media_type: "VIDEO" },
                { media_url: PNG, media_type: "OTHER" },
              ],
            },
          },
          {
            media_url: PNG,
            caption: "Unbekannt",
            permalink: "https://www.instagram.com/p/mock-unknown/",
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "OTHER",
            media_product_type: "FEED",
          },
          {
            media_url: PNG,
            caption: "Album ohne Kinder",
            permalink: "https://www.instagram.com/p/mock-empty/",
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "CAROUSEL_ALBUM",
            media_product_type: "FEED",
          },
          {
            media_url: PNG,
            caption: "Bild 2",
            permalink: "https://www.instagram.com/p/mock-image-2/",
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "IMAGE",
            media_product_type: "FEED",
          },
        ]),
      }),
    );
    await page.goto("/news");
    await expect(page.locator(".socialcard")).toHaveCount(4);
    expect(await page.locator(".socialcard video").count()).toBeGreaterThan(0);
  });

  test("ignores malformed server initial data and still renders the page", async ({
    page,
  }) => {
    const html = await (await page.request.get("/training")).text();
    await page.route("**/training", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/html; charset=utf-8",
        body: html.replace(
          /<meta name="gameday-initial-data" content="[^"]*" \/>/,
          '<meta name="gameday-initial-data" content="{broken" />',
        ),
      }),
    );
    await page.goto("/training");
    await expect(page.locator(".trainingslot").first()).toBeVisible();
  });

  test("impressum renders the Vorstand from server initial data when its API fails", async ({
    page,
  }) => {
    await page.route("**/api/vorstand/public", (route) => route.abort());
    await page.goto("/Impressum");
    await expect(page.getByText("Anne Treib").first()).toBeVisible();
    await expect(page.getByText(/1\. Vorsitzende/)).toBeVisible();
  });

  test("homepage renders sponsors and Vorstand from server initial data when their APIs fail", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route("**/api/sponsors/public", (route) => route.abort());
    await page.route("**/api/vorstand/public", (route) => route.abort());
    await page.goto("/");
    await expect(page.locator(".partnercard").first()).toBeVisible();
    await expect(page.locator(".vorstandcard").first()).toBeVisible();
  });

  test("spiele renders the footer sponsors from server initial data when the API fails", async ({
    page,
  }) => {
    await page.route("**/api/sponsors/public", (route) => route.abort());
    await page.goto("/spiele");
    await expect(page.locator("footer .allsponsors a").first()).toBeVisible();
  });

  test("news renders the list and article from server initial data when their APIs fail", async ({
    page,
  }) => {
    await page.route("**/api/news/public", (route) => route.abort());
    await page.goto("/news");
    await expect(page.locator(".newscardcontainer").first()).toBeVisible();
    await page.route("**/api/news/public/*", (route) => route.abort());
    await page.goto("/news/sommerfest-rueckblick");
    await expect(page.locator("article h1").first()).toBeVisible();
    await expect(page.getByTestId("news-detail-skeleton")).toHaveCount(0);
  });

  test("impressum shows skeleton rows only when navigating without cached Vorstand data", async ({
    page,
  }) => {
    const gate = deferred();
    await mockPublicData(page, { vorstand });
    await page.route("**/api/vorstand/public", async (route) => {
      await gate.promise;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(vorstand),
      });
    });
    await page.goto("/news");
    await page.locator("footer a[href='/Impressum']").click();
    await expect(page).toHaveURL(/\/Impressum$/);
    await expect(
      page.locator("section.cs-card ul[aria-hidden='true'] li"),
    ).toHaveCount(12);
    gate.resolve();
    await expect(page.getByText("Vorstand 1").first()).toBeVisible();
  });
});
