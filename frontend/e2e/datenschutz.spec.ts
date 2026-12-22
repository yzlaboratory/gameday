
import { test, expect } from "./support/fixtures";

test.describe("Datenschutzerklaerung Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/Datenschutzerklaerung");
  });

  test("loads successfully", async ({ page }) => {
    await expect(page.locator("body")).toBeVisible();
  });

  test("displays a privacy policy heading", async ({ page }) => {
    await expect(page.locator("h1, h2").first()).toBeVisible();
  });

  test("contains privacy-related content", async ({ page }) => {
    await expect(page.getByText("Datenschutz").first()).toBeAttached();
  });

  test("mentions data collection", async ({ page }) => {
    await expect(page.getByText("Daten").first()).toBeAttached();
  });

  test("names the controller, hosting provider and supervisory authority", async ({
    page,
  }) => {
    await expect(
      page.getByText("Sportverein Alemannia Thalexweiler e.V.").first(),
    ).toBeVisible();
    await expect(
      page.getByText(/Amazon Web Services EMEA SARL/).first(),
    ).toBeAttached();
    await expect(
      page.getByText(/Unabh&auml;ngiges Datenschutzzentrum Saarland|Unabhängiges Datenschutzzentrum Saarland/).first(),
    ).toBeAttached();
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
