
import { test, expect } from "./support/fixtures";

test.describe("Navigation", () => {
  test("navigates from homepage to Impressum via footer link", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("a[href='/Impressum']").first().click();
    await expect(page).toHaveURL(/\/Impressum/);
    await expect(page.locator("h1", { hasText: /impressum/i })).toBeVisible();
  });

  test("navigates from homepage to Datenschutzerklaerung via footer link", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("a[href='/Datenschutzerklaerung']").first().click();
    await expect(page).toHaveURL(/\/Datenschutzerklaerung/);
  });

  test("navigates back to homepage from Impressum via Startseite link", async ({
    page,
  }) => {
    await page.goto("/Impressum");
    await page.locator("a[href='/']").first().click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("navigates to a news detail page by clicking a news card", async ({
    page,
  }) => {
    await page.goto("/");
    const firstCard = page.locator(".newscardcontainer").first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();
    await expect(page).toHaveURL(/\/news\//);
  });

  test("section eyebrow sits at the same top offset across pages", async ({
    page,
  }) => {
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      const tops: number[] = [];
      for (const path of [
        "/",
        "/spiele",
        "/training",
        "/Impressum",
        "/Datenschutzerklaerung",
      ]) {
        await page.goto(path);
        const eyebrow = page.locator(".section-eyebrow").first();
        await expect(eyebrow).toBeVisible();
        const box = await eyebrow.boundingBox();
        expect(box).not.toBeNull();
        tops.push(Math.round(box!.y));
      }
      expect(new Set(tops).size).toBe(1);
    }
  });
});
