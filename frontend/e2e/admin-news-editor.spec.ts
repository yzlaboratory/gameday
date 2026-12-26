
import { test, expect } from "./support/fixtures";
import { getAdminCreds, loginViaForm } from "./support/admin";

const creds = getAdminCreds();
const hasAdminCredentials = creds !== null;

test.describe("Admin news block editor", () => {
  test.beforeEach(async ({ page, context }, testInfo) => {
    testInfo.skip(!hasAdminCredentials, "admin credentials not configured");
    await context.clearCookies();
    await loginViaForm(page, creds!);
    await page.waitForURL((url) => new URL(url).pathname !== "/admin/login", {
      timeout: 10_000,
    });
  });

  test("creates, edits, reorders, and deletes a block-based article", async ({
    page,
  }) => {
    const slug = `e2e-blocks-${Date.now()}`;
    const title = `E2E Blocks ${Date.now()}`;

    await page.goto("/admin/news/new");

    await expect(page.locator('[data-testid="editor-title"]')).toBeVisible();
    await expect(page.getByText("Block-Inspektor")).toBeVisible();
    await expect(page.getByText("Veröffentlichung")).toBeVisible();
    await expect(page.getByText("Metadaten")).toBeVisible();

    await page.locator('[data-testid="editor-title"]').fill(title);
    await page
      .locator('[data-testid="editor-teaser"]')
      .fill("Kurzfassung für E2E-Test.");

    await page
      .locator('[data-testid="block-paragraph"]')
      .first()
      .fill("Erster Absatz.");

    const firstRow = page.locator('[data-testid="block-row"]').first();
    await firstRow.hover();
    await page
      .locator('[data-testid="block-insert-toggle"]')
      .first()
      .click({ force: true });
    await page.locator('[data-testid="block-insert-heading"]').click();
    await page
      .locator('[data-testid="block-heading"]')
      .fill("Zwischenüberschrift");

    await expect(page.locator('[data-testid="inspector-kind"]')).toHaveText(
      "heading",
    );
    await page.locator('[data-testid="inspector-heading-level-3"]').click();

    await page.locator('[data-testid="tag-preset-Verein"]').click();
    await page.locator('[data-testid="metadata-slug-input"]').fill(slug);

    await page.locator('[data-testid="editor-save-draft"]').click();

    await page.waitForURL(/\/admin\/news\/\d+$/, { timeout: 10_000 });

    const secondRow = page.locator('[data-testid="block-row"]').nth(1);
    await secondRow.hover();
    await secondRow
      .locator('[data-testid="block-move-up"]')
      .dispatchEvent("click");
    await expect(
      page.locator('[data-testid="block-row"]').first(),
    ).toHaveAttribute("data-kind", "heading");

    page.once("dialog", (dialog) => {
      void dialog.accept();
    });
    await page.goto("/admin/news");
    const row = page.getByRole("link").filter({ hasText: title }).first();
    await row.locator('[aria-label="In Papierkorb verschieben"]').click({
      force: true,
    });
  });
});
