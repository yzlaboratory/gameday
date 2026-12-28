
import { test, expect } from "./support/fixtures";

test.describe("Homepage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("loads successfully", async ({ page }) => {
    await expect(page.locator("body")).toBeVisible();
  });

  test("displays the header with club name", async ({ page }) => {
    await expect(page.getByText("SVALEMANNIA").first()).toBeVisible();
    await expect(page.getByText("THALEXWEILER").first()).toBeVisible();
  });

  test("displays the club logo in the header", async ({ page }) => {
    const logo = page.locator("header a[href='/'] img").first();
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("alt", "");
  });

  test("has a News tab in the header", async ({ page }) => {
    const link = page.locator("header a[href='/news']").first();
    await expect(link).toBeVisible();
    await expect(link).toHaveText("News");
  });

  test("News tab shows separate Instagram and news rows", async ({ page }) => {
    await page.goto("/news");
    await expect(page.locator("h1")).toHaveText("News");
    const socials = page.locator(".socials");
    const news = page.locator(".news");
    await expect(socials.locator("h2")).toHaveText(/instagram/i);
    await expect(news.locator("h2")).toHaveText(/news/i);
    const cards = news.locator(".newscardcontainer");
    await expect(cards.first()).toBeVisible();
    await expect(cards).toHaveCount(6);
    const socialsBox = await socials.boundingBox();
    const newsBox = await news.boundingBox();
    expect(socialsBox).not.toBeNull();
    expect(newsBox).not.toBeNull();
    expect(newsBox!.y).toBeGreaterThanOrEqual(socialsBox!.y + socialsBox!.height);
    const firstCardBox = await cards.first().boundingBox();
    const lastCardBox = await cards.nth(5).boundingBox();
    expect(firstCardBox).not.toBeNull();
    expect(lastCardBox).not.toBeNull();
    expect(Math.abs(lastCardBox!.x - firstCardBox!.x)).toBeLessThan(2);
    expect(lastCardBox!.y).toBeGreaterThan(firstCardBox!.y);
  });

  test("exposes a main landmark and keyboard skip link", async ({ page }) => {
    await expect(page.locator("main#main-content")).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: /zum inhalt springen/i }),
    ).toBeFocused();
  });

  test("displays the Vorstand section", async ({ page }) => {
    const vorstand = page.locator(".vorstand h2");
    await vorstand.scrollIntoViewIfNeeded();
    await expect(vorstand).toBeVisible();
    await expect(vorstand).toHaveText(/vorstand/i);
  });

  test("displays board member cards", async ({ page }) => {
    const cards = page.locator(".vorstandcard");
    await cards.first().scrollIntoViewIfNeeded();
    expect(await cards.count()).toBeGreaterThanOrEqual(1);
  });

  test("displays the footer", async ({ page }) => {
    await expect(
      page.getByText("SV Alemannia Thalexweiler").first(),
    ).toBeAttached();
    await expect(page.getByText("Alemaniastraße 21").first()).toBeAttached();
    await expect(page.getByText("66822 Lebach").first()).toBeAttached();
  });

  test("footer shows the current year and full club name", async ({ page }) => {
    await expect(
      page.getByText(`© ${new Date().getFullYear()} SV Alemannia Thalexweiler`),
    ).toBeAttached();
  });

  test("footer contains navigation links", async ({ page }) => {
    await expect(page.locator("a[href='/']").first()).toBeAttached();
    await expect(page.locator("a[href='/Impressum']").first()).toBeAttached();
    await expect(
      page.locator("a[href='/Datenschutzerklaerung']").first(),
    ).toBeAttached();
  });

  test("footer displays sponsor logos", async ({ page }) => {
    const sponsorImgs = page.locator(".allsponsors img");
    await sponsorImgs.first().scrollIntoViewIfNeeded();
    expect(await sponsorImgs.count()).toBeGreaterThanOrEqual(5);
  });

  test("has exactly one h1 and section-level h2 headings", async ({ page }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    const h1 = page.locator("h1").first();
    await expect(h1).toHaveText("SV Alemannia Thalexweiler");
    const headings = await page
      .locator("h2")
      .evaluateAll((nodes) => nodes.map((n) => (n.textContent ?? "").trim()));
    expect(headings).toEqual([
      "Nächste Spiele",
      "Tabelle",
      "Instagram",
      "News",
      "Partner & Förderer",
      "Training",
      "Vorstand",
    ]);
  });

  test("has Instagram link in header", async ({ page }) => {
    await expect(
      page
        .locator("a[href='https://www.instagram.com/sgthalexweileraschbach/']")
        .first(),
    ).toBeAttached();
  });
});
