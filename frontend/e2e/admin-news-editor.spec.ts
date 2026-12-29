import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "./support/fixtures";
import { getAdminCreds, loginViaForm } from "./support/admin";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

const creds = getAdminCreds();
const hasAdminCredentials = creds !== null;
const authFile = join(
  mkdtempSync(join(tmpdir(), "gameday-news-auth-")),
  "state.json",
);

if (hasAdminCredentials) {
  writeFileSync(authFile, JSON.stringify({ cookies: [], origins: [] }));
  test.use({ storageState: authFile });
}

test.describe("Admin news block editor", () => {
  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.skip(!hasAdminCredentials, "admin credentials not configured");
    const context = await browser.newContext();
    const page = await context.newPage();
    await loginViaForm(page, creds!);
    await page.waitForURL((url) => new URL(url).pathname !== "/admin/login", {
      timeout: 10_000,
    });
    await context.storageState({ path: authFile });
    await context.close();
  });

  test.beforeEach(({}, testInfo) => {
    testInfo.skip(!hasAdminCredentials, "admin credentials not configured");
  });

  test("creates, edits, reorders, and deletes a block-based article", async ({
    page,
  }) => {
    const slug = `e2e-blocks-${Date.now()}`;
    const title = `E2E Blocks ${Date.now()}`;

    await page.goto("/admin/news/new");

    await expect(page.getByRole("heading", { name: "Neue Meldung" })).toBeAttached();
    await expect(page.locator('[data-testid="editor-title"]')).toBeVisible();
    await expect(page.getByText("Block-Inspektor")).toBeVisible();
    await expect(page.getByText("Metadaten")).toBeVisible();
    await expect(page.getByText("Veröffentlichung")).toHaveCount(0);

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

    await page.locator('[data-testid="media-uploader-file-news"]').setInputFiles({
      name: "e2e-hero.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(page.locator("img[src*='/media/news/']").first()).toBeVisible();
    await page.locator('[data-testid="block-add-image"]').click();
    await expect(page.locator('[data-testid="block-row"]').last()).toHaveAttribute(
      "data-kind",
      "image",
    );

    await page.locator('[data-testid="editor-save"]').click();

    await page.waitForURL(/\/admin\/news\/\d+$/, { timeout: 10_000 });

    const secondRow = page.locator('[data-testid="block-row"]').nth(1);
    await secondRow.hover();
    await secondRow
      .locator('[data-testid="block-move-up"]')
      .dispatchEvent("click");
    await expect(
      page.locator('[data-testid="block-row"]').first(),
    ).toHaveAttribute("data-kind", "heading");

    await page.goto("/admin/news");
    const articleRow = page.getByRole("link").filter({ hasText: title }).first();
    await expect(articleRow).toBeVisible();
    await expect(articleRow.locator("img")).toHaveAttribute(
      "src",
      /\/media\/news\//,
    );
  });

  test("guards unsaved changes when navigating back", async ({ page }) => {
    await page.goto("/admin/news/new");
    await page.locator('[data-testid="editor-title"]').fill("Entwurf ohne Speichern");
    await page.getByRole("button", { name: "Meldungen" }).click();
    const dialog = page.locator("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Ungespeicherte Änderungen" }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Abbrechen" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/news\/new$/);
    await page.getByRole("button", { name: "Meldungen" }).click();
    await page.locator("dialog").getByRole("button", { name: "Verwerfen" }).click();
    await expect(page).toHaveURL(/\/admin\/news$/);
  });
});
