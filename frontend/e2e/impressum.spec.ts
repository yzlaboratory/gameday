
import { test, expect } from "./support/fixtures";

test.describe("Impressum Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/Impressum");
  });

  test("loads successfully", async ({ page }) => {
    await expect(page.locator("body")).toBeVisible();
  });

  test("displays the Impressum heading", async ({ page }) => {
    await expect(page.locator("h1")).toContainText(/impressum/i);
  });

  test("shows the responsible person", async ({ page }) => {
    await expect(page.getByText("Yannik Zeyer").first()).toBeVisible();
  });

  test("shows the address", async ({ page }) => {
    await expect(page.getByText("Zum Eisresch 36a").first()).toBeVisible();
    await expect(page.getByText("66822 Lebach").first()).toBeVisible();
  });

  test("displays the Kontakt section", async ({ page }) => {
    await expect(page.locator("h2", { hasText: /kontakt/i })).toBeVisible();
    await expect(page.getByText("0151 2222 8048")).toBeVisible();
    await expect(
      page.getByText("vorstand@svthalexweiler.de"),
    ).toBeVisible();
  });

  test("displays the Redaktionell verantwortlich section", async ({ page }) => {
    await expect(
      page.locator("h2", { hasText: /redaktionell verantwortlich/i }),
    ).toBeVisible();
  });

  test("includes the header", async ({ page }) => {
    await expect(page.getByText("SVALEMANNIA").first()).toBeVisible();
  });

  test("includes the footer", async ({ page }) => {
    await expect(
      page.getByText("SV Alemannia Thalexweiler").first(),
    ).toBeAttached();
  });
});
