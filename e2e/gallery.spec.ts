
import { test, expect } from "./support/fixtures";

test.describe("Gallery Components", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test.describe("News Gallery", () => {
    test("has navigation arrows on desktop", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await expect(
        page.locator(".newsNextButton button[aria-label='Next'] svg"),
      ).toBeAttached();
      await expect(
        page.locator(".newsPrevButton button[aria-label='Previous'] svg"),
      ).toBeAttached();
    });

    test("news cards link to detail pages", async ({ page }) => {
      const firstLink = page.locator(".newscardcontainer a").first();
      await expect(firstLink).toHaveAttribute("href", /\/news\//);
    });

    test("news cards show title, tag, date, and description", async ({
      page,
    }) => {
      const firstCard = page.locator(".newscardcontainer").first();
      await expect(firstCard.locator("h1").first()).not.toHaveText("");
      await expect(firstCard.locator("h3").first()).not.toHaveText("");
      await expect(firstCard.locator("p").first()).not.toHaveText("");
    });

    test("news cards display images", async ({ page }) => {
      await expect(
        page.locator(".newscardcontainer img").first(),
      ).toBeVisible();
    });
  });

  test.describe("Vorstand Gallery", () => {
    test("displays board member cards", async ({ page }) => {
      const cards = page.locator(".vorstandcard");
      await cards.first().scrollIntoViewIfNeeded();
      expect(await cards.count()).toBeGreaterThanOrEqual(6);
    });

    test("board member cards show images", async ({ page }) => {
      const imgs = page.locator(".vorstandcard img");
      await imgs.first().scrollIntoViewIfNeeded();
      expect(await imgs.count()).toBeGreaterThanOrEqual(1);
    });
  });
});
