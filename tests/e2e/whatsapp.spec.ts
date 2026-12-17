import { expect, test } from "@playwright/test";
import { CLOSED, OPEN } from "../../playwright.config";
import { CLIP_INS, shopper, signIn } from "./support/shop";

const CHAT = "https://wa.me/message/5EXU5MQ2N5Y3B1";
const button = (page: import("@playwright/test").Page) =>
  page.getByRole("button", { name: "Contact us: WhatsApp chat or a request" });

test("the WhatsApp button sits bottom right and opens a menu: the chat (new tab) or a request", async ({
  page,
}) => {
  for (const path of ["/", "/shop", `/product/${CLIP_INS}`, "/contact"]) {
    await page.goto(OPEN + path);
    await expect(button(page), path).toBeVisible();
    // In its own landmark, reachable like the header, main and footer (2026-12-10).
    await expect(page.getByRole("complementary", { name: "Contact us" })).toBeVisible();
  }
  const box = (await button(page).boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x + box.width).toBeGreaterThan(viewport.width - 60);
  expect(box.y + box.height).toBeGreaterThan(viewport.height - 60);

  await button(page).click();
  const chat = page.getByRole("link", { name: /Chat on WhatsApp/ });
  await expect(chat).toHaveAttribute("href", CHAT);
  await expect(chat).toHaveAttribute("target", "_blank");
  await page.keyboard.press("Escape");
  await expect(chat).toHaveCount(0);

  // Contact also lists WhatsApp.
  await expect(page.locator("main").getByRole("link", { name: /^WhatsApp/ })).toHaveAttribute(
    "href",
    CHAT,
  );
});

test("the request form asks for photos and a video for an exchange", async ({ page }) => {
  await page.goto(OPEN + "/");
  await button(page).click();
  await page.getByRole("button", { name: /Send us a request/ }).click();
  const dialog = page.getByRole("dialog", { name: "Send us a request" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Your name").fill("Meera Iyer");
  await dialog.getByLabel("Phone number").fill("9812345678");
  await dialog.getByLabel("Email").fill("meera@example.com");
  await dialog.getByLabel("What is it about?").selectOption("EXCHANGE");
  await dialog.getByLabel("Order ID").fill("HC-100001");
  await dialog.getByLabel("Message").fill("The colour is wrong.");
  await dialog.getByRole("button", { name: "Send request" }).click();
  await expect(
    dialog.getByText(/For an exchange, add at least 3 photos and 1 video/),
  ).toBeVisible();
});

test("it's also on Coming soon, and not at checkout", async ({ page, request }) => {
  await page.goto(CLOSED + "/");
  await expect(button(page)).toBeVisible();

  const { email } = await shopper(request, "wa");
  await signIn(page, email);
  await page.goto(OPEN + "/checkout");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(button(page)).toHaveCount(0);
});
