
import { test, expect } from "./support/fixtures";
import { mockPublicData } from "./support/public-mocks";

test.describe("Mobile sponsor visibility", () => {
  test.describe("phone (375x812)", () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await mockPublicData(page);
      await page.goto("/");
    });

    test("renders a sponsor rotator within the first two cards of the news gallery", async ({
      page,
    }) => {
      const gallery = page.locator(".galleryContainer").first();
      await expect(gallery).toBeVisible();
      const sponsorIndex = await gallery.evaluate((el) => {
        const visibleChildren = Array.from(el.children).filter(
          (child) => getComputedStyle(child as HTMLElement).display !== "none",
        ) as HTMLElement[];
        return visibleChildren.findIndex((c) =>
          c.querySelector("img[alt='Sponsor']"),
        );
      });
      expect(sponsorIndex).toBeLessThan(2);
    });

    test("does not render the desktop news sponsor slot on mobile", async ({
      page,
    }) => {
      const gallery = page.locator(".galleryContainer").first();
      await expect(gallery).toBeVisible();
      const violations = await gallery.evaluate((el) => {
        const imgs = Array.from(
          el.querySelectorAll("img[alt='Sponsor']"),
        ) as HTMLImageElement[];
        const bad: string[] = [];
        for (const img of imgs) {
          const root = img.closest(".shrink-0") as HTMLElement | null;
          if (!root) continue;
          const isDesktopOnly = root.classList.contains("hidden");
          if (isDesktopOnly && getComputedStyle(root).display !== "none") {
            bad.push("desktop-only sponsor visible at mobile width");
          }
        }
        return bad;
      });
      expect(violations).toEqual([]);
    });
  });

  test.describe("desktop (1440x900)", () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await mockPublicData(page);
      await page.goto("/");
    });

    test("keeps the desktop news sponsor slot at visible position 3 (fourth item)", async ({
      page,
    }) => {
      const gallery = page.locator(".galleryContainer").first();
      await expect(gallery).toBeVisible();
      const sponsorIndex = await gallery.evaluate((el) => {
        const visibleChildren = Array.from(el.children).filter(
          (child) => getComputedStyle(child as HTMLElement).display !== "none",
        ) as HTMLElement[];
        return visibleChildren.findIndex((c) =>
          c.querySelector("img[alt='Sponsor']"),
        );
      });
      expect(sponsorIndex).toBe(3);
    });

    test("hides the mobile-only news sponsor slot on desktop", async ({
      page,
    }) => {
      const gallery = page.locator(".galleryContainer").first();
      await expect(gallery).toBeVisible();
      const violations = await gallery.evaluate((el) => {
        const imgs = Array.from(
          el.querySelectorAll("img[alt='Sponsor']"),
        ) as HTMLImageElement[];
        const bad: string[] = [];
        for (const img of imgs) {
          const root = img.closest(".shrink-0") as HTMLElement | null;
          if (!root) continue;
          if (
            root.classList.contains("lg:hidden") &&
            getComputedStyle(root).display !== "none"
          ) {
            bad.push("mobile-only sponsor visible at desktop width");
          }
        }
        return bad;
      });
      expect(violations).toEqual([]);
    });
  });
});
