
import { test, expect } from "./support/fixtures";

const testPath = "sommerfest-rueckblick";

const allSeededPaths = [
  "saisonstart-2026",
  "auswaertssieg-bezirksliga",
  "jugendcup-erfolg",
  "neuer-trainer",
  "spendenaktion",
  "sommerfest-rueckblick",
];

test.describe("News Detail Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/news/${testPath}`);
  });

  test("loads successfully", async ({ page }) => {
    await expect(page.locator("body")).toBeVisible();
  });

  test("displays the news title", async ({ page }) => {
    const title = page.locator("h1").first();
    await expect(title).toBeVisible();
    await expect(title).not.toHaveText("");
  });

  test("displays the article tag", async ({ page }) => {
    await expect(page.getByText("FESTLICHKEIT").first()).toBeVisible();
  });

  test("displays the article image as a 16:9 hero", async ({ page }) => {
    const img = page.locator("article img").first();
    await expect(img).toBeVisible();
    const box = await img.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width / box!.height).toBeGreaterThan(1.6);
    expect(box!.width / box!.height).toBeLessThan(1.9);
  });

  test("has a back link to the news tab", async ({ page }) => {
    const back = page.getByRole("link", { name: /zurück zu news/i }).first();
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute("href", "/news");
  });

  test("uses one h1 for the title and no h1 headings in the body", async ({
    page,
  }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator(".article-body h1")).toHaveCount(0);
  });

  test("displays the long-form article text", async ({ page }) => {
    const body = page.getByText("Demo-Artikel").first();
    await body.scrollIntoViewIfNeeded();
    await expect(body).toBeVisible();
  });

  test("includes the header", async ({ page }) => {
    await expect(page.getByText("SVALEMANNIA").first()).toBeVisible();
  });

  test("includes the footer", async ({ page }) => {
    await expect(
      page.getByText("SV Alemannia Thalexweiler").first(),
    ).toBeAttached();
  });

  test("all news paths are accessible", async ({ request }) => {
    for (const slug of allSeededPaths) {
      const res = await request.get(`/news/${slug}`);
      expect(res.status()).toBe(200);
    }
  });
});
