import { test, expect } from "./support/fixtures";
import { getAdminCreds, loginViaForm } from "./support/admin";

const creds = getAdminCreds();
const hasAdminCredentials = creds !== null;

test.describe("Admin Vorstand dialog", () => {
  test.beforeEach(async ({ page, context }, testInfo) => {
    testInfo.skip(!hasAdminCredentials, "admin credentials not configured");
    await context.clearCookies();
    await loginViaForm(page, creds!);
    await page.waitForURL((url) => new URL(url).pathname !== "/admin/login", {
      timeout: 10_000,
    });
  });

  test("opens the edit dialog inside the viewport and closes it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin/vorstand");
    await page.getByRole("button", { name: "Bearbeiten" }).first().click();

    const dialog = page.locator("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Mitglied bearbeiten" }),
    ).toBeVisible();

    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeLessThanOrEqual(1);
    expect(box!.height).toBeLessThanOrEqual(900);

    await dialog.getByRole("button", { name: "Abbrechen" }).click();
    await expect(page.locator("dialog")).toHaveCount(0);
  });
});
