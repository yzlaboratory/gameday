
import { test, expect } from "./support/fixtures";

const standingsFixture = {
  fetchedAt: "2026-04-16T10:00:00.000Z",
  competition: {
    slug: "bezirksliga-ill",
    name: "Bezirksliga Ill/Theel",
    season: "25/26",
  },
  standings: [
    {
      rank: 1,
      matches: 24,
      wins: 17,
      draws: 3,
      defeats: 4,
      goalsFor: 60,
      goalsAgainst: 20,
      goalDifference: 40,
      points: 54,
      penaltyPoints: 0,
      team: {
        slug: "sv-habach-m1-2025-26",
        clubSlug: "sv-habach",
        name: "SV Habach",
        shortName: "SVH",
        logo: null,
      },
      isOwnClub: false,
    },
    {
      rank: 11,
      matches: 24,
      wins: 8,
      draws: 6,
      defeats: 10,
      goalsFor: 44,
      goalsAgainst: 51,
      goalDifference: -7,
      points: 30,
      penaltyPoints: 0,
      team: {
        slug: "sg-thalexweiler-aschbach-m1-2025-26",
        clubSlug: "sv-thalexweiler",
        name: "SG Thalex./Aschbach",
        shortName: "SGT",
        logo: null,
      },
      isOwnClub: true,
    },
  ],
};

const fixturesFixture = {
  fetchedAt: "2026-04-16T10:00:00.000Z",
  fixtures: [
    {
      id: 1,
      slug: "sv-thalexweiler-m1-sc-heiligenwald-m1-260419",
      kickoff: "2026-04-19T15:00:00+02:00",
      home: {
        name: "SG Thalex./Aschbach",
        shortName: "SGT",
        clubSlug: "sv-thalexweiler",
        logo: null,
      },
      away: {
        name: "SC Heiligenwald",
        shortName: "SCH",
        clubSlug: "sc-heiligenwald",
        logo: null,
      },
      ourSide: "home",
      competition: "Bezirksliga Ill/Theel",
      competitionShort: "BL Ill/Theel",
      category: "Liga",
      live: false,
    },
    {
      id: 2,
      slug: "sv-bubach-calmesweiler-m1-sv-thalexweiler-m1-260426",
      kickoff: "2026-04-26T15:00:00+02:00",
      home: {
        name: "SV Bubach-Calmesweiler",
        shortName: "SBC",
        clubSlug: "sv-bubach-calmesweiler",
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

async function stripInitialData(page: import("@playwright/test").Page) {
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") {
      await route.fallback();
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

async function mockFupa(
  page: import("@playwright/test").Page,
  overrides: {
    standings?: unknown;
    fixtures?: unknown;
  } = {},
) {
  await stripInitialData(page);
  await page.route("**/api/fupa/standings", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(overrides.standings ?? standingsFixture),
    });
  });
  await page.route("**/api/fupa/fixtures", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(overrides.fixtures ?? fixturesFixture),
    });
  });
}

test.describe("FuPa standings + fixtures", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test.describe("homepage order", () => {
    test("renders sections in the self-updating-first order (fixtures → table → instagram → news → partners → training → vorstand)", async ({
      page,
    }) => {
      await mockFupa(page);
      await page.goto("/");

      await expect(page.locator(".fixturecard").first()).toBeVisible();
      await expect(page.locator(".leaguetable")).toBeVisible();
      await expect(page.locator(".vorstand")).toBeVisible();

      const titles = await page
        .locator("h2")
        .evaluateAll((nodes) => nodes.map((n) => (n.textContent ?? "").trim()));
      expect(titles).toEqual([
        "Nächste Spiele",
        "Tabelle",
        "Instagram",
        "News",
        "Partner & Förderer",
        "Training",
        "Vorstand",
      ]);
    });
  });

  test.describe("TABELLE section", () => {
    test.beforeEach(async ({ page }) => {
      await mockFupa(page);
      await page.goto("/");
      await expect(page.locator(".leaguetable")).toBeVisible();
    });

    test("renders 16-column header and the right row count", async ({
      page,
    }) => {
      await expect(
        page.locator(".leaguetable thead", { hasText: "#" }),
      ).toBeVisible();
      await expect(page.locator(".leaguetable tbody tr")).toHaveCount(2);
    });

    test("highlights the own club's row", async ({ page }) => {
      const own = page.locator("[data-own-club='true']");
      await expect(own).toHaveCount(1);
      await expect(own).toContainText("SG Thalex./Aschbach");
    });

    test("shows long team names including reserve suffixes in full on mobile", async ({
      page,
    }) => {
      const longName = "SG Marpingen-Urexweiler II";
      await mockFupa(page, {
        standings: {
          ...standingsFixture,
          standings: standingsFixture.standings.map((row) =>
            row.isOwnClub
              ? { ...row, team: { ...row.team, name: longName } }
              : row,
          ),
        },
      });
      await page.setViewportSize({ width: 390, height: 900 });
      await page.goto("/");
      const ownRow = page.locator(".leaguetable tbody tr[data-own-club='true']");
      await expect(ownRow).toContainText(longName);
      const teamName = ownRow.locator("td").nth(1).locator("span").last();
      const overflow = await teamName.evaluate((el) => ({
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
    });

    test("shows the last-updated timestamp", async ({ page }) => {
      await expect(
        page.getByText("zuletzt aktualisiert", { exact: false }),
      ).toBeVisible();
    });

    test("collapses to two rows around the club and expands on click", async ({
      page,
    }) => {
      const standings = Array.from({ length: 16 }, (_, index) => ({
        rank: index + 1,
        matches: 17,
        wins: 8,
        draws: 5,
        defeats: 4,
        goalsFor: 30,
        goalsAgainst: 20,
        goalDifference: 10,
        points: 29,
        penaltyPoints: 0,
        team: {
          slug: `team-${index + 1}`,
          clubSlug: `club-${index + 1}`,
          name: `Team ${index + 1}`,
          shortName: `T${index + 1}`,
          logo: null,
        },
        isOwnClub: index === 7,
      }));
      await mockFupa(page, {
        standings: {
          fetchedAt: standingsFixture.fetchedAt,
          competition: standingsFixture.competition,
          standings,
        },
      });
      await page.goto("/");

      const table = page.locator(".leaguetable");
      const rows = table.locator("tbody tr");
      const toggle = page.locator(".leaguestandings button");
      await expect(rows).toHaveCount(5);
      await expect(rows.first()).toContainText("Team 6");
      await expect(rows.last()).toContainText("Team 10");
      await expect(
        table.locator("tbody tr[data-own-club='true']"),
      ).toContainText("Team 8");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveText(/alle plätze anzeigen/i);
      await expect(toggle).toHaveAttribute("aria-controls", /.+/);
      expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);

      await toggle.click();
      await page.evaluate(() => {
        (
          document.querySelector(
            ".leaguestandings button",
          ) as HTMLButtonElement
        ).click();
      });
      await expect(rows).toHaveCount(5);

      await toggle.click();
      await expect(rows).toHaveCount(16);
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(toggle).toHaveText(/weniger anzeigen/i);
      const animationWrap = page
        .locator(".leaguetable")
        .locator("xpath=..");
      await expect
        .poll(() =>
          animationWrap.evaluate(
            (el) => (el as HTMLElement).style.transition,
          ),
        )
        .toBe("");

      await toggle.click();
      await expect(rows).toHaveCount(5);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
    });

    test("keeps the table within bounds when the club is near either end", async ({
      page,
    }) => {
      const makeStandings = (ownIndex: number) =>
        Array.from({ length: 16 }, (_, index) => ({
          rank: index + 1,
          matches: 17,
          wins: 8,
          draws: 5,
          defeats: 4,
          goalsFor: 30,
          goalsAgainst: 20,
          goalDifference: 10,
          points: 29,
          penaltyPoints: 0,
          team: {
            slug: `team-${index + 1}`,
            clubSlug: `club-${index + 1}`,
            name: `Team ${index + 1}`,
            shortName: `T${index + 1}`,
            logo: null,
          },
          isOwnClub: index === ownIndex,
        }));

      await mockFupa(page, {
        standings: {
          fetchedAt: standingsFixture.fetchedAt,
          competition: standingsFixture.competition,
          standings: makeStandings(0),
        },
      });
      await page.goto("/");
      const rows = page.locator(".leaguetable tbody tr");
      await expect(rows).toHaveCount(3);
      await expect(rows.first()).toContainText("Team 1");
      await expect(rows.last()).toContainText("Team 3");

      await page.unroute("**/api/fupa/standings");
      await mockFupa(page, {
        standings: {
          fetchedAt: standingsFixture.fetchedAt,
          competition: standingsFixture.competition,
          standings: makeStandings(15),
        },
      });
      await page.reload();
      await expect(rows).toHaveCount(3);
      await expect(rows.first()).toContainText("Team 14");
      await expect(rows.last()).toContainText("Team 16");
    });
  });

  test.describe("NÄCHSTE SPIELE section", () => {
    test.beforeEach(async ({ page }) => {
      await mockFupa(page);
      await page.goto("/");
      await expect(page.locator(".fixturecard").first()).toBeVisible();
    });

    test("renders fixture cards with kickoff, teams, H/A tag and competition", async ({
      page,
    }) => {
      await expect(page.locator(".fixturecard")).toHaveCount(2);
      const firstCard = page.locator(".fixturecard").first();
      await expect(firstCard).toContainText("So., 19.04.2026");
      await expect(firstCard).toContainText("15:00");
      await expect(firstCard).toContainText("SG Thalex./Aschbach");
      await expect(firstCard).toContainText("SC Heiligenwald");
      await expect(firstCard).toContainText("Heim");
      await expect(firstCard).toContainText("Bezirksliga Ill/Theel");
    });

    test("marks only the first upcoming fixture as the next match", async ({
      page,
    }) => {
      const cards = page.locator(".fixturecard");
      await expect(cards.nth(0)).toHaveAttribute("data-featured", "true");
      await expect(cards.nth(0)).toContainText("Nächstes Spiel");
      await expect(cards.nth(1)).not.toHaveAttribute("data-featured", "true");
    });

    test("shows Heim/Auswärts labels instead of single-letter chips", async ({
      page,
    }) => {
      const cards = page.locator(".fixturecard");
      await expect(cards.nth(0)).toContainText("Heim");
      await expect(cards.nth(1)).toContainText("Auswärts");
    });

    test("links to /spiele via 'Alle Spiele'", async ({ page }) => {
      const link = page.getByRole("link", { name: /alle spiele/i });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "/spiele");
    });

    test("reuses the homepage fixtures when navigating to /spiele", async ({
      page,
    }) => {
      await page.getByRole("link", { name: /alle spiele/i }).click();
      await expect(page).toHaveURL(/\/spiele$/);
      await expect(page.locator(".fixturecard").first()).toBeVisible();
    });
  });

  test.describe("/spiele page", () => {
    test.beforeEach(async ({ page }) => {
      await mockFupa(page);
      await page.goto("/spiele");
      await expect(page.locator(".fixturecard").first()).toBeVisible();
    });

    test("has a Spiele heading and lists fixtures grouped by month", async ({
      page,
    }) => {
      await expect(page.locator("h1", { hasText: /spiele/i })).toBeVisible();
      await expect(page.getByText("April 2026")).toBeVisible();
      await expect(page.locator(".fixturecard")).toHaveCount(2);
    });
  });

  test.describe("empty/error states", () => {
    test("shows placeholder when standings API returns empty", async ({
      page,
    }) => {
      await mockFupa(page, {
        standings: {
          fetchedAt: null,
          competition: null,
          standings: [],
        },
      });
      await page.goto("/");
      await expect(
        page.getByText("Die Tabelle ist derzeit nicht verfügbar."),
      ).toBeVisible();
    });

    test("shows placeholder when fixtures API returns empty", async ({
      page,
    }) => {
      await mockFupa(page, {
        fixtures: {
          fetchedAt: null,
          fixtures: [],
        },
      });
      await page.goto("/");
      await expect(
        page.getByText("Derzeit sind keine Spiele angesetzt."),
      ).toBeVisible();
    });

    test("shows the empty state on /spiele when the fixtures request fails", async ({
      page,
    }) => {
      await stripInitialData(page);
      await page.route("**/api/fupa/fixtures", (route) =>
        route.fulfill({ status: 500, body: "{}" }),
      );
      await page.goto("/spiele");
      await expect(
        page.getByText("Derzeit sind keine Spiele angesetzt."),
      ).toBeVisible();
    });

    test("shows the placeholder on the homepage when the fixtures request fails", async ({
      page,
    }) => {
      await stripInitialData(page);
      await page.route("**/api/fupa/fixtures", (route) =>
        route.fulfill({ status: 500, body: "{}" }),
      );
      await page.goto("/");
      await expect(
        page.getByText("Derzeit sind keine Spiele angesetzt."),
      ).toBeVisible();
    });
  });
});
