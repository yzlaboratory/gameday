import { test, expect } from "./support/fixtures";
import { mockPublicData } from "./support/public-mocks";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const nextFixture = {
  fetchedAt: "2026-12-21T10:00:00.000Z",
  fixtures: [
    {
      id: 1,
      slug: "sv-ueberroth-m1-sv-thalexweiler-m1-270228",
      kickoff: "2027-02-28T14:30:00+01:00",
      home: {
        name: "SV Überroth",
        shortName: "UEBER",
        clubSlug: "sv-ueberroth",
        logo: null,
      },
      away: {
        name: "SG Thalex./Aschbach",
        shortName: "SGT",
        clubSlug: "sv-thalexweiler",
        logo: null,
      },
      ourSide: "away",
      competition: "Bezirksliga Ill/Theel",
      competitionShort: "BL Ill/Theel",
      category: "Liga",
      live: false,
    },
  ],
};

const standingsPayload = {
  fetchedAt: "2026-12-21T10:00:00.000Z",
  competition: {
    slug: "bezirksliga-ill",
    name: "Bezirksliga Ill/Theel",
    season: "26/27",
  },
  standings: [
    {
      rank: 1,
      matches: 16,
      wins: 12,
      draws: 1,
      defeats: 3,
      goalsFor: 48,
      goalsAgainst: 20,
      goalDifference: 28,
      points: 37,
      penaltyPoints: 0,
      team: {
        slug: "vfb-heusweiler-m1-2026-27",
        clubSlug: "vfb-heusweiler",
        name: "VfB Heusweiler",
        shortName: "HEUS",
        logo: null,
      },
      isOwnClub: false,
    },
    {
      rank: 13,
      matches: 17,
      wins: 5,
      draws: 2,
      defeats: 10,
      goalsFor: 38,
      goalsAgainst: 38,
      goalDifference: 0,
      points: 17,
      penaltyPoints: 0,
      team: {
        slug: "sg-thalexweiler-aschbach-m1-2026-27",
        clubSlug: "sv-thalexweiler",
        name: "SG Thalex./Aschbach",
        shortName: "SGT",
        logo: null,
      },
      isOwnClub: true,
    },
  ],
};

test.describe("Homepage layout", () => {
  test("renders a dedicated Partner & Förderer section as a one-row rail with named cards", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockPublicData(page);
    await page.goto("/");
    const partners = page.locator(".partners .partnercard");
    await partners.first().scrollIntoViewIfNeeded();
    await expect(page.locator(".partners h2")).toHaveText(
      /partner & förderer/i,
    );
    await expect(partners).toHaveCount(8);
    await expect(partners.nth(0)).toContainText("Sponsor 1");
    await expect(partners.nth(0)).toContainText("Demo-Tagline 1");
    await expect(partners.nth(0)).toHaveAttribute(
      "aria-label",
      "Website von Sponsor 1",
    );
    await expect(partners.nth(0).locator("img")).toHaveAttribute(
      "alt",
      "Logo Sponsor 1",
    );
    await expect(partners.nth(0).locator("h3")).toHaveText("Sponsor 1");
    const first = await partners.nth(0).boundingBox();
    const second = await partners.nth(1).boundingBox();
    const third = await partners.nth(2).boundingBox();
    expect(Math.abs(second!.y - first!.y)).toBeLessThan(2);
    expect(Math.abs(third!.y - first!.y)).toBeLessThan(2);
    expect(third!.x).toBeGreaterThan(second!.x);
    expect(first!.width).toBeGreaterThan(150);
    const rail = page.locator(".partners [data-rail-item]").first().locator("..");
    const dims = await rail.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(dims.scrollWidth).toBeGreaterThan(dims.clientWidth);

    await expect(
      page.locator(".partners button[aria-label='Automatisches Weiterscrollen pausieren']"),
    ).toBeVisible();
    const partnersSection = page.locator(".partners");
    await expect(
      partnersSection.getByRole("button", { name: "Alle anzeigen" }),
    ).toBeVisible();

    await partnersSection.getByRole("button", { name: "Alle anzeigen" }).click();
    await expect(
      partnersSection.getByRole("button", { name: "Weniger anzeigen" }),
    ).toBeVisible();
    const expandedFirst = await partners.nth(0).boundingBox();
    const expandedSecond = await partners.nth(1).boundingBox();
    const expandedThird = await partners.nth(2).boundingBox();
    expect(Math.abs(expandedSecond!.y - expandedFirst!.y)).toBeLessThan(2);
    expect(expandedThird!.y).toBeGreaterThan(expandedFirst!.y + 50);
  });

  test("partner rail paginates with arrows on desktop and expands to four columns", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockPublicData(page);
    await page.goto("/");
    const partners = page.locator(".partners .partnercard");
    await partners.first().scrollIntoViewIfNeeded();
    await expect(partners.nth(0)).toBeVisible();
    await expect(
      page.locator(".partners").getByText("1–4 von 8"),
    ).toBeVisible();
    const rail = page.locator(".partners [data-rail-item]").first().locator("..");
    await page
      .locator(".partners button[aria-label='Weitere Elemente']")
      .click();
    await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await expect(
      page.locator(".partners").getByText("5–8 von 8"),
    ).toBeVisible();
    await page
      .locator(".partners")
      .getByRole("button", { name: "Alle anzeigen" })
      .click();
    const y0 = (await partners.nth(0).boundingBox())!.y;
    const y3 = (await partners.nth(3).boundingBox())!.y;
    const y4 = (await partners.nth(4).boundingBox())!.y;
    expect(Math.abs(y3 - y0)).toBeLessThan(2);
    expect(y4).toBeGreaterThan(y0 + 50);
  });

  test("partner rail disables autoplay controls under prefers-reduced-motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mockPublicData(page);
    await page.goto("/");
    await expect(page.locator(".partners .partnercard").first()).toBeVisible();
    await expect(
      page.locator(".partners button[aria-label='Automatisches Weiterscrollen pausieren']"),
    ).toHaveCount(0);
    await expect(
      page.locator(".partners button[aria-label='Weitere Elemente']"),
    ).toBeVisible();
  });

  test("sponsor wall uses deterministic light tiles with named alts and links", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockPublicData(page);
    await page.goto("/");
    const sponsors = page.locator(".allsponsors a");
    await sponsors.first().scrollIntoViewIfNeeded();
    await expect(sponsors).toHaveCount(8);
    const labels = await sponsors.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-label")),
    );
    expect(labels[0]).toBe("Website von Sponsor 1");
    expect(labels[7]).toBe("Website von Sponsor 8");
    const firstImg = sponsors.first().locator("img");
    await expect(firstImg).toHaveAttribute("alt", "Logo Sponsor 1");
    const classes = await firstImg.getAttribute("class");
    expect(classes).not.toContain("invert");
    expect(classes).not.toContain("grayscale");
  });

  test("shows four Instagram posts beside the latest news card on wide screens", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await mockPublicData(page);
    await page.route("**/api/instagram", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          Array.from({ length: 6 }, (_, index) => ({
            media_url: PNG,
            caption: `Beitrag ${index + 1}`,
            permalink: `https://www.instagram.com/p/mock-${index + 1}/`,
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "IMAGE",
            media_product_type: "FEED",
          })),
        ),
      });
    });
    await page.goto("/");
    const socials = page.locator(".socials");
    const latestNews = page.locator(".latest-news");
    await expect(socials.locator(".socialcard")).toHaveCount(4);
    await expect(latestNews.locator(".newscardcontainer")).toHaveCount(1);
    await expect(latestNews.locator(".newscardcontainer")).toContainText(
      "Dreikampf 2026",
    );
    const socialsBox = await socials.boundingBox();
    const newsBox = await latestNews.boundingBox();
    expect(socialsBox).not.toBeNull();
    expect(newsBox).not.toBeNull();
    expect(newsBox!.x).toBeGreaterThanOrEqual(socialsBox!.x + socialsBox!.width);
    expect(Math.abs(newsBox!.y - socialsBox!.y)).toBeLessThan(4);
    const cards = await page
      .locator(".socials .socialcard, .latest-news .newscardcontainer")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        }),
      );
    expect(cards).toHaveLength(5);
    for (const card of cards) {
      expect(Math.abs(card.width - cards[0]!.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(card.height - cards[0]!.height)).toBeLessThanOrEqual(1);
    }
  });

  test("stacks the latest news card below socials on mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockPublicData(page);
    await page.route("**/api/instagram", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          Array.from({ length: 6 }, (_, index) => ({
            media_url: PNG,
            caption: `Beitrag ${index + 1}`,
            permalink: `https://www.instagram.com/p/mock-${index + 1}/`,
            timestamp: "2026-12-20T10:00:00+0000",
            media_type: "IMAGE",
            media_product_type: "FEED",
          })),
        ),
      });
    });
    await page.goto("/");
    const socials = page.locator(".socials");
    const latestNews = page.locator(".latest-news");
    await expect(socials.locator(".socialcard")).toHaveCount(4);
    await expect(latestNews.locator(".newscardcontainer")).toHaveCount(1);
    const socialsBox = await socials.boundingBox();
    const newsBox = await latestNews.boundingBox();
    expect(socialsBox).not.toBeNull();
    expect(newsBox).not.toBeNull();
    expect(newsBox!.y).toBeGreaterThanOrEqual(socialsBox!.y + socialsBox!.height);
  });

  test("vorstand cards use a grid with portrait alts and a monogram fallback", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockPublicData(page);
    await page.route("**/api/vorstand/public", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            id: 1,
            name: "Björn Perius",
            role: "Präsident",
            email: "b.perius@example.org",
            phone: null,
            portrait: null,
            status: "active",
            displayOrder: 1,
          },
          {
            id: 2,
            name: "Christian Schwirz",
            role: "Präsident",
            email: null,
            phone: "0178 8094 579",
            portrait: {
              id: 9,
              variants: { "320w": PNG },
              mimeType: "image/png",
            },
            status: "active",
            displayOrder: 2,
          },
        ]),
      });
    });
    await page.goto("/");
    const cards = page.locator(".vorstandcard");
    await cards.first().scrollIntoViewIfNeeded();
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toContainText("BP");
    await expect(cards.nth(0).locator("img")).toHaveCount(0);
    await expect(cards.nth(1).locator("img")).toHaveAttribute(
      "alt",
      "Foto Christian Schwirz",
    );
    const first = await cards.nth(0).boundingBox();
    const second = await cards.nth(1).boundingBox();
    expect(second!.x).toBeGreaterThan(first!.x);
    expect(Math.abs(second!.y - first!.y)).toBeLessThan(2);
    await expect(
      page.locator(".vorstand button[aria-label='Automatisches Weiterscrollen pausieren']"),
    ).toHaveCount(0);
    await expect(
      page.locator(".vorstand button[aria-label='Weitere Elemente']"),
    ).toBeVisible();
    await page.locator(".vorstand").getByRole("button", { name: "Alle anzeigen" }).click();
    await expect(
      page.locator(".vorstand").getByRole("button", { name: "Weniger anzeigen" }),
    ).toBeVisible();
  });

  test("first fixture is highlighted as the next match when fixtures exist", async ({
    page,
  }) => {
    await mockPublicData(page);
    await page.route("**/api/fupa/fixtures", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(nextFixture),
      });
    });
    await page.goto("/");
    const card = page.locator(".fixturecard");
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute("data-featured", "true");
    await expect(card).toContainText("Nächstes Spiel");
    await expect(card).toContainText("Auswärts");
    await expect(card).toContainText("So., 28.02.2027");
  });

  test("standings table hides S/U/N/Tore on mobile and shows them on desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await mockPublicData(page);
    await page.route("**/api/fupa/standings", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(standingsPayload),
      });
    });
    await page.goto("/");
    await page.locator(".leaguetable").scrollIntoViewIfNeeded();
    const mobileHeaders = await page
      .locator(".leaguetable thead th:visible")
      .allInnerTexts();
    expect(mobileHeaders.map((t) => t.trim())).toEqual([
      "#",
      "TEAM",
      "SP",
      "DIFF.",
      "P",
    ]);
    const mobileDims = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(mobileDims.scrollWidth).toBeLessThanOrEqual(mobileDims.clientWidth + 1);

    await page.setViewportSize({ width: 1280, height: 800 });
    const desktopHeaders = await page
      .locator(".leaguetable thead th:visible")
      .allInnerTexts();
    expect(desktopHeaders.map((t) => t.trim())).toEqual([
      "#",
      "TEAM",
      "SP",
      "S",
      "U",
      "N",
      "TORE",
      "DIFF.",
      "P",
    ]);
  });
});
