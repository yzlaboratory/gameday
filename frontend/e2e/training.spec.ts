
import { test, expect } from "./support/fixtures";

test.describe("Training times", () => {
  test.describe("homepage", () => {
    test("renders the Training section between Partner & Förderer and Vorstand", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/");
      await expect(page.locator(".partners h2")).toBeVisible();

      const headings = await page
        .locator("h2")
        .evaluateAll((nodes) => nodes.map((n) => (n.textContent ?? "").trim()));
      const partners = headings.indexOf("Partner & Förderer");
      const training = headings.indexOf("Training");
      const vorstand = headings.indexOf("Vorstand");
      expect(partners).toBeGreaterThan(-1);
      expect(training).toBeGreaterThan(partners);
      expect(vorstand).toBeGreaterThan(training);
    });

    test("does not render news or Instagram on the homepage anymore", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(page.locator(".news")).toHaveCount(0);
      await expect(page.locator(".socials")).toHaveCount(0);
    });

    test("shows a calm message instead of placeholder boxes when no slots exist", async ({
      page,
    }) => {
      await page.route("**/api/training/public", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            slots: [],
            banner: { message: null, updatedAt: "1970-01-01T00:00:00.000Z" },
          }),
        });
      });
      await page.goto("/");
      const section = page.locator(".trainingsection");
      await expect(
        section.getByText("Trainingszeiten werden gerade aktualisiert."),
      ).toBeVisible();
      await expect(section.locator(".trainingslot")).toHaveCount(0);
    });

    test("shows weekday headers for all seven days", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/");
      const section = page.locator(".trainingsection");
      for (const day of [
        "Montag",
        "Dienstag",
        "Mittwoch",
        "Donnerstag",
        "Freitag",
        "Samstag",
        "Sonntag",
      ]) {
        await expect(section.getByText(day, { exact: true })).toBeVisible();
      }
    });
  });

  test.describe("/training page", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/training");
    });

    test("has a Training page heading", async ({ page }) => {
      await expect(page.locator("h1", { hasText: /training/i })).toBeVisible();
    });

    test("groups days under the single h1 with h3 day headings", async ({
      page,
    }) => {
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator(".trainingsection h3").first()).toBeVisible();
    });

    test("renders slot cards with time, trainer and visibility chip", async ({
      page,
    }) => {
      const slots = page.locator(".trainingslot");
      await expect(slots.first()).toBeVisible();
      const count = await slots.count();
      expect(count).toBeGreaterThan(0);

      const first = slots.first();
      await expect(first).toContainText(/^\d{2}:\d{2}/);
      await expect(first).toContainText("Trainer:");
      await expect(first.locator("a[href^='tel:']")).toHaveCount(1);
      await expect(first).toContainText(
        /offen für Gäste|Anmeldung erforderlich|nur Mitglieder/,
      );
    });

    test("phone numbers are tappable via tel:", async ({ page }) => {
      const tel = page.locator(".trainingslot a[href^='tel:']").first();
      await expect(tel).toBeVisible();
      const href = await tel.getAttribute("href");
      expect(href).toMatch(/^tel:\+?\d+$/);
    });

    test("marks an 'Alte Herren' slot as 'offen für Gäste'", async ({
      page,
    }) => {
      const alteHerren = page
        .locator(".trainingslot", { hasText: "Alte Herren" })
        .first();
      await expect(alteHerren).toBeVisible();
      await expect(alteHerren).toContainText("offen für Gäste");
    });
  });

  test.describe("mobile /training page (375x812)", () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto("/training");
    });

    test("page renders and does not overflow horizontally at the document level", async ({
      page,
    }) => {
      await expect(page.locator(".trainingslot").first()).toBeVisible();
      const dims = await page.evaluate(() => ({
        scrollWidth: document.body.scrollWidth,
        clientWidth: document.body.clientWidth,
      }));
      expect(dims.scrollWidth).toBeLessThanOrEqual(dims.clientWidth);
    });

    test("training days stack vertically without horizontal scrolling", async ({
      page,
    }) => {
      await expect(page.locator(".trainingslot").first()).toBeVisible();
      const dims = await page
        .locator(".trainingsection")
        .first()
        .evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        }));
      expect(dims.scrollWidth).toBeLessThanOrEqual(dims.clientWidth + 1);
      const dayBlocks = page.locator(".trainingsection .trainingday:visible");
      expect(await dayBlocks.count()).toBeGreaterThanOrEqual(1);
      await expect(dayBlocks.first()).toBeVisible();
      const boxes = await dayBlocks.evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().y),
      );
      for (let i = 1; i < boxes.length; i++) {
        expect(boxes[i]).toBeGreaterThan(boxes[i - 1]);
      }
    });
  });
});
