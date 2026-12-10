import { expect, test } from "@playwright/test";
import { OPEN } from "../../playwright.config";

/** The page fits the phone: no sideways scrolling and no zooming out (the browser widens its window when content overflows). */
async function expectFitsScreen(page: import("@playwright/test").Page) {
  const screen = page.viewportSize()?.width ?? 0;
  const { inner, scroll } = await page.evaluate(() => ({
    inner: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(inner).toBe(screen);
  expect(scroll).toBeLessThanOrEqual(screen);
}

test.describe("home page on a phone", () => {
  test("new arrivals turn with the buttons and a swipe; the page itself never scrolls sideways", async ({
    page,
  }) => {
    // Customer favourites: the photo deck of new arrivals (owner, 2026-11-24; it replaced the
    // 3D product rings). Reduced motion keeps it from moving on by itself during the test.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(OPEN + "/");
    const deck = page
      .getByRole("region", { name: "Customer favourites" })
      .getByRole("region", { name: "New arrivals" });
    await deck.scrollIntoViewIfNeeded();
    const caption = deck.locator("[aria-live=polite]");
    await expect(caption).toHaveText(/^1 of \d+:/);
    await deck.getByRole("button", { name: "Next favourite" }).click();
    await expect(caption).toHaveText(/^2 of \d+:/);
    // A sideways swipe on the top photo goes on to the next (and opens no product). The
    // photos are back on screen first: on phones the buttons sit well below them.
    const stack = deck.locator('div[class*="aspect-[4/5]"]');
    // Retried: a swipe while the photos are still settling after the press is ignored.
    await expect(async () => {
      await stack.evaluate((el) => el.scrollIntoView({ block: "center" }));
      const box = await stack.boundingBox();
      if (!box) throw new Error("no photo stack");
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.8, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.1, y + 4, { steps: 12 });
      await page.mouse.up();
      await expect(caption).toHaveText(/^3 of \d+:/, { timeout: 1500 });
    }).toPass({ timeout: 15_000 });
    await expect(page).toHaveURL(OPEN + "/");
    await expectFitsScreen(page);
  });

  test("shop by concern and every section fit a phone, after scrolling to the end", async ({
    page,
  }) => {
    await page.goto(OPEN + "/");
    await expect(page.locator("canvas")).toHaveCount(0);
    // Shop by concern: the spotlight slider fits the phone (owner, 2026-11-23).
    const spotlight = page
      .getByRole("region", { name: "What would you like to change?" })
      .locator(".hc-spot");
    await expect(spotlight).toBeVisible();
    await expect(spotlight.getByRole("link", { name: /^See More/ })).toBeVisible();
    const box = await spotlight.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= (page.viewportSize()?.width ?? 0)).toBe(true);
    // Scroll through every section (so each one reveals), then check the width again.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
    });
    await expect(page.getByRole("region", { name: "Frequently asked questions" })).toBeVisible();
    await expectFitsScreen(page);
  });
});
