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
  test("renders a dedicated Partner & Förderer section before Instagram with named cards", async ({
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
    expect(third!.y).toBeGreaterThan(first!.y + 50);
    expect(first!.width).toBeGreaterThan(150);
    const order = await page.evaluate(() => {
      const sections = [
        ...document.querySelectorAll("section.partners, section.socials"),
      ];
      return sections.map((s) => s.className.split(" ")[0]);
    });
    expect(order).toEqual(["partners", "socials"]);
  });

  test("partner grid expands to four columns on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockPublicData(page);
    await page.goto("/");
    const partners = page.locator(".partners .partnercard");
    await partners.first().scrollIntoViewIfNeeded();
    const y0 = (await partners.nth(0).boundingBox())!.y;
    const y3 = (await partners.nth(3).boundingBox())!.y;
    const y4 = (await partners.nth(4).boundingBox())!.y;
    expect(Math.abs(y3 - y0)).toBeLessThan(2);
    expect(y4).toBeGreaterThan(y0 + 50);
  });

  test("shows the Instagram follow card when the feed is empty", async ({
    page,
  }) => {
    await mockPublicData(page);
    await page.goto("/");
    const follow = page.locator(
      ".socials a[href='https://www.instagram.com/sgthalexweileraschbach/']",
    );
    await follow.scrollIntoViewIfNeeded();
    await expect(follow).toBeVisible();
    await expect(follow).toContainText("Folge uns auf Instagram");
    await expect(page.locator(".socials .socialcard")).toHaveCount(0);
  });

  test("shows a grid of Instagram posts when the feed has items", async ({
    page,
  }) => {
    await mockPublicData(page);
    await page.route("**/api/instagram", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            media_url: PNG,
            caption: "Beitrag eins",
            permalink: "https://instagram.com/p/1",
            timestamp: "2026-03-22T10:00:00.000Z",
            media_type: "IMAGE",
            media_product_type: "FEED",
          },
          {
            media_url: PNG,
            caption: "Beitrag zwei",
            permalink: "https://instagram.com/p/2",
            timestamp: "2026-03-21T10:00:00.000Z",
            media_type: "IMAGE",
            media_product_type: "FEED",
          },
        ]),
      });
    });
    await page.goto("/");
    const cards = page.locator(".socials .socialcard");
    await cards.first().scrollIntoViewIfNeeded();
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText("22.03.2026");
    await expect(cards.first()).toContainText("Beitrag eins");
  });

  test("renders news as a responsive grid without carousels or injected sponsor ads", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockPublicData(page);
    await page.goto("/");
    const cards = page.locator(".news .newscardcontainer");
    await cards.first().scrollIntoViewIfNeeded();
    await expect(cards).toHaveCount(6);
    await expect(page.locator(".galleryContainer")).toHaveCount(0);
    await expect(page.locator("img[alt='Sponsor']")).toHaveCount(0);
    const first = await cards.nth(0).boundingBox();
    const second = await cards.nth(1).boundingBox();
    const fourth = await cards.nth(3).boundingBox();
    expect(second!.x).toBeGreaterThan(first!.x);
    expect(Math.abs(second!.y - first!.y)).toBeLessThan(2);
    expect(fourth!.y).toBeGreaterThan(first!.y + 50);
    await expect(page.locator(".news .newscardcontainer h3")).toHaveCount(6);
    await expect(page.locator(".news .newscardcontainer h1")).toHaveCount(0);
  });

  test("news cards use uploaded responsive variants with srcset", async ({
    page,
  }) => {
    await mockPublicData(page);
    await page.goto("/");
    const img = page.locator(".news .newscardcontainer img").first();
    await expect(img).toHaveAttribute("srcset", / 400w, .* 800w, .* 1600w$/);
    await expect(img).toHaveAttribute("sizes", /33vw/);
  });

  test("tablet news cards are half-width grid cells instead of full-screen slides", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await mockPublicData(page);
    await page.goto("/");
    const card = page.locator(".news .newscardcontainer").first();
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    expect(box!.width).toBeLessThan(400);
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
