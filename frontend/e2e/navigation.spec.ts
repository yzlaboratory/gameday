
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

  test("navigates to the News tab from the header", async ({ page }) => {
    await page.goto("/");
    await page.locator("header a[href='/news']").first().click();
    await expect(page).toHaveURL(/\/news$/);
    await expect(page.locator("h1")).toHaveText("News");
  });

  test("navigates to a news detail page by clicking a news card", async ({
    page,
  }) => {
    await page.goto("/news");
    const firstCard = page.locator(".newscardcontainer").first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();
    await expect(page).toHaveURL(/\/news\//);
  });

  test("counts tab opens for Start, Spiele, Training and News", async ({
    page,
  }) => {
    const bodies: string[] = [];
    page.on("request", (req) => {
      if (
        req.method() === "POST" &&
        req.url().includes("/api/analytics/view")
      ) {
        bodies.push(req.postData() ?? "");
      }
    });
    await page.goto("/");
    await expect.poll(() => bodies.length).toBe(1);
    await page.locator("header a[href='/spiele']").first().click();
    await expect.poll(() => bodies.length).toBe(2);
    await page.locator("header a[href='/training']").first().click();
    await page.locator("header a[href='/news']").first().click();
    await expect.poll(() => bodies.length).toBe(4);
    expect(bodies.map((body) => JSON.parse(body).path)).toEqual([
      "/",
      "/spiele",
      "/training",
      "/news",
    ]);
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
        "/news",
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
