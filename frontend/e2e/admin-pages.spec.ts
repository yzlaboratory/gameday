import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "./support/fixtures";
import { getAdminCreds, loginViaForm } from "./support/admin";

const creds = getAdminCreds();
const hasAdminCredentials = creds !== null;
const authFile = join(
  mkdtempSync(join(tmpdir(), "gameday-admin-auth-")),
  "state.json",
);

if (hasAdminCredentials) {
  writeFileSync(authFile, JSON.stringify({ cookies: [], origins: [] }));
  test.use({ storageState: authFile });
}

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

test.describe("Admin pages", () => {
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

  test("dashboard and sidebar render without placeholder controls", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Übersicht" })).toBeVisible();
    await expect(page.getByText("Nächste Termine")).toHaveCount(0);
    await expect(page.getByText("Bald verfügbar.")).toHaveCount(0);
    await expect(page.getByLabel("Benachrichtigungen")).toHaveCount(0);
    await expect(page.getByPlaceholder("Suchen…")).toHaveCount(0);
    const aside = page.locator("aside");
    await expect(aside.getByText("Termine")).toHaveCount(0);
    await expect(aside.getByText("Mitglieder")).toHaveCount(0);
    await expect(aside.getByText("Einstellungen")).toHaveCount(0);
    await expect(aside.getByText("bald")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Neue Meldung" })).toHaveCount(0);
    await expect(page.getByText("Offene Aufgaben")).toHaveCount(0);
    await expect(page.getByText("Zuletzt geändert")).toHaveCount(0);
    await expect(page.getByText("Aktivität")).toBeVisible();

    const view = await page.request.post("/api/analytics/view", {
      data: { path: "/" },
    });
    expect(view.status()).toBe(204);
    const tabs = await page.request.get("/api/analytics/tabs?days=7");
    expect(tabs.status()).toBe(200);
  });

  test("news list rows open the editor by click and keyboard", async ({
    page,
  }) => {
    await page.goto("/admin/news");
    await expect(page.getByRole("button", { name: /Entwurf/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Papierkorb/ })).toHaveCount(0);
    await expect(page.getByText("Status", { exact: true })).toHaveCount(0);
    const firstRow = page.getByRole("link", { name: /bearbeiten$/ }).first();
    await expect(firstRow).toBeVisible();
    await firstRow.click();
    await expect(page).toHaveURL(/\/admin\/news\/\d+$/);

    await page.goto("/admin/news");
    const keyboardRow = page.getByRole("link", { name: /bearbeiten$/ }).first();
    await keyboardRow.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/admin\/news\/\d+$/);

    await page.goto("/admin/news");
    const spaceRow = page.getByRole("link", { name: /bearbeiten$/ }).first();
    await spaceRow.focus();
    await page.keyboard.press("Space");
    await expect(page).toHaveURL(/\/admin\/news\/\d+$/);
  });

  test("media upload dialog uploads a new image", async ({ page }) => {
    await page.goto("/admin/media");
    await expect(
      page.locator("[data-testid^=media-row-]").first(),
    ).toBeVisible();
    await page.locator("[data-testid=view-toggle-grid]").click();
    const cells = page.locator("[data-testid^=media-cell-]");
    await expect(cells.first()).toBeVisible();
    const before = await cells.count();

    await page.locator("[data-testid=media-upload-open]").click();
    const dialog = page.locator("[data-testid=media-upload-dialog]");
    await expect(dialog).toBeVisible();
    await page.locator("[data-testid=upload-file]").setInputFiles({
      name: "e2e-upload.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await expect(dialog.getByText("e2e-upload.png")).toBeVisible();
    await page.locator("[data-testid=upload-submit]").click();
    await expect(dialog).toHaveCount(0);
    await expect(cells).toHaveCount(before + 1);

    await page.locator("[data-testid=media-detail-delete]").click();
    const deleteDialog = page.locator("dialog");
    await expect(
      deleteDialog.getByRole("heading", { name: "Medium löschen" }),
    ).toBeVisible();
    await deleteDialog.getByRole("button", { name: "Löschen" }).click();
    await expect(deleteDialog).toHaveCount(0);
    await expect(cells).toHaveCount(before);
  });

  test("sponsor row opens the edit page and saves changes", async ({ page }) => {
    await page.goto("/admin/sponsors");
    await page.getByRole("link", { name: "Allianz bearbeiten" }).click();
    await expect(page).toHaveURL(/\/admin\/sponsors\/\d+$/);
    await expect(page.getByLabel("Name")).toHaveValue("Allianz");
    await expect(page.getByText("Startseite · Partner & Förderer")).toBeVisible();
    await expect(page.getByText("Footer · Partner & Förderer")).toBeVisible();
    await expect(page.getByText("Social-Karussell")).toHaveCount(0);
    await page.locator(".rac-group").first().locator("button").click();
    await page.locator(".rac-cell").filter({ hasText: /^15$/ }).first().click();
    await page.getByRole("button", { name: "Leeren" }).first().click();
    await expect(
      page.locator(".rac-group").first().locator(".rac-segment[data-placeholder]").first(),
    ).toBeVisible();

    await page.getByLabel("Name").fill("Allianz E2E");
    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page).toHaveURL(/\/admin\/sponsors$/);
    await expect(
      page.getByRole("link", { name: "Allianz E2E bearbeiten" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Allianz E2E bearbeiten" }).click();
    await page.getByLabel("Name").fill("Allianz");
    await page.getByRole("button", { name: "Speichern" }).click();
  });

  test("sponsor status actions archive and reactivate without leaving the list", async ({
    page,
  }) => {
    await page.goto("/admin/sponsors");
    await expect(page.getByRole("button", { name: "Pausieren" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pausiert" })).toHaveCount(0);
    await expect(page.getByText("Falk", { exact: true }).first()).toBeVisible();
    const search = page.getByLabel("Sponsoren durchsuchen");
    await search.fill("Allianz");
    await expect(
      page.getByRole("link", { name: "Allianz bearbeiten" }).first(),
    ).toBeVisible();
    await search.fill("");
    const sponsorRow = () =>
      page
        .locator('[data-testid^="sponsor-row-"]')
        .filter({ hasText: "Allianz" })
        .first();
    const row = sponsorRow();
    await row.getByRole("button", { name: "Archivieren" }).click();
    await expect(
      page.getByTestId("toast").filter({ hasText: "Sponsor archiviert" }),
    ).toBeVisible();
    const archivedRow = sponsorRow();
    await expect(
      archivedRow.getByRole("button", { name: "Reaktivieren" }),
    ).toBeVisible();
    await archivedRow.getByRole("button", { name: "Reaktivieren" }).click();
    await expect(
      page.getByTestId("toast").filter({ hasText: "Sponsor aktiviert" }),
    ).toBeVisible();
    await expect(
      sponsorRow().getByRole("button", { name: "Archivieren" }),
    ).toBeVisible();
  });

  test("archiving and deleting a sponsor uses the centered confirmation", async ({
    page,
  }) => {
    await page.goto("/admin/sponsors");
    const sponsorRow = () =>
      page
        .locator('[data-testid^="sponsor-row-"]')
        .filter({ hasText: "Allianz" })
        .first();
    const row = sponsorRow();
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Archivieren" }).click();
    await expect(
      page.getByTestId("toast").filter({ hasText: "Sponsor archiviert" }),
    ).toBeVisible();
    const archivedRow = sponsorRow();
    await expect(
      archivedRow.getByRole("button", { name: "Reaktivieren" }),
    ).toBeVisible();
    await archivedRow.getByRole("button", { name: "Endgültig löschen" }).click();
    const dialog = page.locator("dialog");
    await expect(dialog.getByRole("heading", { name: "Sponsor löschen" })).toBeVisible();
    await dialog.getByRole("button", { name: "Löschen" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Allianz bearbeiten" })).toHaveCount(0);
  });

  test("training dialog opens, validates and creates a slot", async ({
    page,
  }) => {
    await page.goto("/admin/training");
    await expect(
      await page
        .getByLabel("Saisonbanner-Text")
        .evaluate((el) => getComputedStyle(el).resize),
    ).toBe("none");
    await expect(page.getByRole("button", { name: /Verborgen/ })).toHaveCount(0);
    await expect(page.getByText("Verbergen")).toHaveCount(0);
    await expect(page.getByText("Keine Einträge.")).toHaveCount(0);
    await page.getByRole("button", { name: "Neuer Trainingseintrag" }).click();
    const dialog = page.locator("dialog");
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeLessThanOrEqual(1);

    await dialog.getByRole("button", { name: "Speichern" }).click();
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Gruppe").fill("E2E Training");
    await dialog.getByLabel("Trainer*in").fill("E2E Trainer");
    await dialog.getByLabel("Telefon").fill("0151 0000000");
    await dialog.getByText("Freitag", { exact: true }).click();
    await expect(dialog.getByRole("radio", { name: "Freitag" })).toBeChecked();
    await dialog.getByRole("button", { name: "Speichern" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText("E2E Training")).toBeVisible();

    const row = page
      .locator("div")
      .filter({ hasText: "E2E Training" })
      .filter({ has: page.getByRole("button", { name: "Löschen" }) })
      .last();
    await row.getByRole("button", { name: "Löschen" }).click();
    const confirmDialog = page.locator("dialog");
    await expect(
      confirmDialog.getByRole("heading", { name: "Trainingseintrag löschen" }),
    ).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Löschen" }).click();
    await expect(confirmDialog).toHaveCount(0);
    await expect(page.getByText("E2E Training")).toHaveCount(0);
  });

  test("admins page creates an administrator and issues a reset link", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/admin/admins");
    const email = `e2e-admin-${Date.now()}@example.com`;
    await page.locator("form input[type=email]").fill(email);
    const password = page.locator("form input[type=password]");
    await expect(password).toHaveCount(1);
    await password.fill("Q7vT2mN9xLp4-Wq8");
    await page.getByRole("button", { name: "Administrator anlegen" }).click();
    await expect(page.getByText(email)).toBeVisible();

    const row = page
      .locator("div")
      .filter({ has: page.getByText(email) })
      .filter({ has: page.getByRole("button", { name: "Reset-Link ausstellen" }) })
      .last();
    await row.getByRole("button", { name: "Reset-Link ausstellen" }).click();
    await expect(page.getByText("Einmalig verwendbarer Reset-Link")).toBeVisible();
    await page.locator("[data-testid=admins-copy-reset]").click();
    await expect(
      page.getByTestId("toast").filter({ hasText: "Reset-Link kopiert" }),
    ).toBeVisible();
  });

  test("vorstand edit dialog saves, creates, changes status and deletes", async ({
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
    await dialog.getByRole("button", { name: "Speichern" }).click();
    await expect(page.locator("dialog")).toHaveCount(0);
    const toast = page
      .getByTestId("toast")
      .filter({ hasText: "Mitglied gespeichert" });
    await expect(toast).toBeVisible();
    const toastBox = await toast.boundingBox();
    expect(toastBox).not.toBeNull();
    expect(toastBox!.y + toastBox!.height).toBeLessThanOrEqual(900);

    await page.getByRole("button", { name: "Neues Mitglied" }).click();
    await dialog.getByLabel("Name").fill("E2E Person");
    await dialog.getByLabel("Rolle / Titel").fill("Testrolle");
    await dialog.getByRole("button", { name: "Speichern" }).click();
    await expect(page.locator("dialog")).toHaveCount(0);
    await expect(page.getByText("E2E Person")).toBeVisible();

    await expect(page.getByRole("button", { name: /Ehemalig/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Verborgen/ })).toHaveCount(0);
    await expect(page.getByLabel(/Status von/)).toHaveCount(0);
  });

  test("vorstand portrait todo deep link opens the edit dialog", async ({
    page,
  }) => {
    const res = await page.request.get("/api/vorstand");
    expect(res.status()).toBe(200);
    const members = (await res.json()) as Array<{ id: number }>;
    expect(members.length).toBeGreaterThan(0);
    await page.goto(`/admin/vorstand?edit=${members[0].id}`);
    const dialog = page.locator("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Mitglied bearbeiten" }),
    ).toBeVisible();
    await expect(page).not.toHaveURL(/[?&]edit=/);
    await dialog.getByRole("button", { name: "Dialog schließen" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("vorstand members can be reordered with keyboard drag", async ({
    page,
  }) => {
    await page.goto("/admin/vorstand");
    const names = page.locator(
      "div.cs-card.flex.flex-col.overflow-hidden.group .font-display",
    );
    await expect(names.first()).toBeVisible();
    const before = await names.allInnerTexts();
    expect(before.length).toBeGreaterThan(0);
    const handle = page
      .getByRole("button", { name: "Ziehen zum Umsortieren" })
      .first();
    await handle.focus();
    await page.keyboard.press("Space");
    await expect(
      page.getByRole("status").filter({ hasText: "droppable area 1" }),
    ).toBeVisible();
    await expect
      .poll(
        async () => {
          const text = await page.getByRole("status").innerText();
          if (text.includes("droppable area 2")) return text;
          await page.keyboard.press("ArrowRight");
          return text;
        },
        { intervals: [100] },
      )
      .toContain("droppable area 2");
    await page.keyboard.press("Space");
    await expect.poll(async () => names.allInnerTexts()).not.toEqual(before);
  });

  test("list pages surface load errors and recover via retry", async ({
    page,
  }) => {
    const failBody = JSON.stringify({
      code: "error",
      message: "Server nicht erreichbar",
    });
    await page.route("**/api/auth/admins", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: failBody,
        });
      } else {
        await route.continue();
      }
    });
    await page.goto("/admin/admins");
    await expect(page.getByRole("alert")).toContainText("Server nicht erreichbar");
    await page.unroute("**/api/auth/admins");
    await page.getByRole("button", { name: "Erneut versuchen" }).click();
    await expect(
      page.getByRole("button", { name: "Reset-Link ausstellen" }).first(),
    ).toBeVisible();

    await page.route(/\/api\/news\?status=published/, (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: failBody,
      }),
    );
    await page.goto("/admin/news");
    await expect(page.getByRole("alert")).toContainText("Server nicht erreichbar");
    await page.unroute(/\/api\/news\?status=published/);
    await page.getByRole("button", { name: "Erneut versuchen" }).click();
    await expect(page.getByRole("link", { name: /bearbeiten$/ }).first()).toBeVisible();
  });

  test("public preview switches page and device", async ({ page }) => {
    await page.goto("/admin/public");
    const frame = page.locator("iframe").first();
    await expect(frame).toHaveAttribute("src", "/");
    await page.getByRole("tab", { name: "Training" }).click();
    await expect(frame).toHaveAttribute("src", "/training");
    await page.getByRole("radio", { name: "Smartphone" }).click();
    await expect(
      page.locator("[data-testid=preview-frame-wrapper]"),
    ).toHaveAttribute("data-device", "mobile");
    await page.locator("[data-testid=preview-reload]").click();
    await expect(page.locator("iframe").first()).toHaveAttribute("src", "/training");
  });
});
