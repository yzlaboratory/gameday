
import { test, expect } from "./support/fixtures";
import { mockPublicData } from "./support/public-mocks";

const viewports: Array<[string, number, number]> = [
  ["mobile", 375, 667],
  ["tablet", 768, 1024],
  ["desktop", 1280, 720],
];

for (const [name, width, height] of viewports) {
  test.describe(`Responsive Design — ${name} (${width}x${height})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height });
      await mockPublicData(page);
      await page.goto("/");
    });

    test("loads without horizontal overflow", async ({ page }) => {
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
    });

    test("header is visible", async ({ page }) => {
      await expect(page.getByText("SVALEMANNIA").first()).toBeVisible();
    });

    test("news section is visible", async ({ page }) => {
      await expect(page.locator(".news h2")).toHaveText(/alemannia news/i);
      await expect(page.locator(".newscardcontainer").first()).toBeVisible();
    });

    test("footer is present", async ({ page }) => {
      await expect(
        page.locator("text=SV Alemannia Thalexweiler").first(),
      ).toHaveCount(1);
    });
  });
}
