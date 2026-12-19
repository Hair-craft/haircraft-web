import { expect, test, type Page } from "@playwright/test";
import { defaultVariant } from "@/lib/product/variants";
import { API, API_DOWN, OPEN } from "../../playwright.config";
import {
  CLIP_INS,
  adminOrder,
  auth,
  cancelUnpaidOrders,
  payByApi,
  placeOrderByApi,
  product,
  setProductStatus,
  setStock,
  shopper,
  signIn,
  signInWithoutScript,
} from "./support/shop";

const PONYTAIL = "wrap-around-ponytail";
const main = (page: Page) => page.locator("main");
const orderCards = (page: Page) =>
  main(page).getByRole("list", { name: "Orders" }).getByRole("listitem");

test.beforeAll(async ({ request }) => {
  await cancelUnpaidOrders(request);
  for (const slug of [CLIP_INS, PONYTAIL])
    await setStock(request, defaultVariant((await product(request, slug)).variants)!.id, 80);
});
test.afterAll(async ({ request }) => cancelUnpaidOrders(request));

test.describe("the orders list", () => {
  test("newest first, with status filters and an empty state", async ({ page, request }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    const first = await placeOrderByApi(request, token, addressId, { skipAdd: true });
    const second = await placeOrderByApi(request, token, addressId, { pay: "ONLINE" });
    const third = await placeOrderByApi(request, token, addressId, { slug: PONYTAIL });
    await signIn(page, email);

    await page
      .getByRole("navigation", { name: "My account" })
      .getByRole("link", { name: "My orders" })
      .click();
    await expect(page).toHaveURL(OPEN + "/account/orders");
    await expect(orderCards(page)).toHaveCount(3);
    await expect(orderCards(page).nth(0)).toContainText(third.orderNumber);
    await expect(orderCards(page).nth(0)).toContainText("Wrap-around Ponytail");
    await expect(orderCards(page).nth(0)).toContainText("Pay on delivery");
    await expect(orderCards(page).nth(1)).toContainText(second.orderNumber);
    await expect(orderCards(page).nth(1)).toContainText("Awaiting payment");
    await expect(orderCards(page).nth(2)).toContainText(first.orderNumber);

    await main(page).getByRole("link", { name: "Awaiting payment", exact: true }).click();
    await expect(page).toHaveURL(OPEN + "/account/orders?status=pending_payment");
    await expect(orderCards(page)).toHaveCount(1);
    await main(page).getByRole("link", { name: "Delivered", exact: true }).click();
    await expect(main(page).getByText("No orders here")).toBeVisible();

    // The overview shows the latest.
    await page.goto(OPEN + "/account");
    await expect(main(page)).toContainText(`Latest: ${third.orderNumber}`);
  });

  test("pages of 20", async ({ page, request }) => {
    const { email, token, addressId } = await shopper(request, "orders.many");
    for (let i = 0; i < 21; i++)
      await placeOrderByApi(request, token, addressId, { skipAdd: i === 0 });
    await signIn(page, email);
    await page.goto(OPEN + "/account/orders");
    await expect(orderCards(page)).toHaveCount(20);
    await page
      .getByRole("navigation", { name: "Pages" })
      .getByRole("link", { name: "Next ›" })
      .click();
    await expect(page).toHaveURL(OPEN + "/account/orders?page=2");
    await expect(orderCards(page)).toHaveCount(1);
  });

  test("a new customer sees an empty list", async ({ page, request }) => {
    const { email } = await shopper(request, "orders.none");
    await signIn(page, email);
    await page.goto(OPEN + "/account/orders");
    await expect(main(page).getByText("No orders yet")).toBeVisible();
    await expect(main(page).getByTestId("guest-orders-hint")).toContainText(
      "Sign in with the email you gave at checkout",
    );
    await expect(main(page).getByRole("link", { name: "Start shopping" })).toBeVisible();
  });
});

test.describe("an order's page", () => {
  test("progress, items, address; cancelling an unpaid order", async ({ page, request }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    const order = await placeOrderByApi(request, token, addressId, { skipAdd: true });
    await signIn(page, email);
    await page.goto(OPEN + "/account/orders");
    await orderCards(page).first().click();
    await expect(page).toHaveURL(`${OPEN}/account/orders/${order.orderNumber}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(order.orderNumber);

    const progress = page.getByRole("list", { name: "Order progress" });
    await expect(progress).toContainText("Placed (done)");
    await expect(progress).toContainText("Confirmed (done)");
    await expect(progress).toContainText("Shipped (not yet)");
    await expect(main(page)).toContainText("Classic Straight Clip-in Set");
    await expect(main(page)).toContainText("Mumbai, Maharashtra 400050");
    await expect(main(page)).toContainText("Cash on delivery");

    await page.getByText("Cancel this order").click();
    await expect(
      page.getByText("Nothing has been charged, so there's nothing to refund."),
    ).toBeVisible();
    await page.getByRole("radio", { name: "Other" }).check();
    await page.getByRole("button", { name: "Cancel order" }).click();
    await expect(
      page.getByText("Please tell us a little more (at least 3 characters)."),
    ).toBeVisible();
    await page.getByLabel("Anything to add? (needed for Other)").fill("Moving house");
    await page.getByRole("button", { name: "Cancel order" }).click();

    await expect(page.getByText("Your order is cancelled.")).toBeVisible();
    await expect(main(page).getByRole("heading", { name: "Cancelled" })).toBeVisible();
    await expect(main(page)).toContainText("Reason: Other: Moving house");
    await expect(page.getByText("Cancel this order")).toHaveCount(0);
  });

  test("a missing order photo shows the placeholder, not a broken image (launch audit, 2026-12-19)", async ({
    page,
    request,
  }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    const order = await placeOrderByApi(request, token, addressId, { skipAdd: true });
    await signIn(page, email);
    const items = () => main(page).getByRole("list", { name: "Items in your order" });

    // The photo the order was bought with.
    await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
    await expect(items().getByTestId("order-photo")).toHaveCount(1);
    await expect(items().getByTestId("photo-placeholder")).toHaveCount(0);

    // Its file is gone (the picture store answers 403): the placeholder instead.
    await page.route(
      (url) =>
        url.pathname === "/_next/image" &&
        decodeURIComponent(url.searchParams.get("url") ?? "").includes("/products/"),
      (route) => route.fulfill({ status: 403, body: "" }),
    );
    await page.reload();
    await expect(items().getByTestId("photo-placeholder")).toHaveCount(1);
    await expect(items().getByTestId("order-photo")).toHaveCount(0);
    await expect(main(page)).toContainText("Classic Straight Clip-in Set");
  });

  test("a paid order, cancelled, says its refund has started", async ({ page, request }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    const order = await placeOrderByApi(request, token, addressId, {
      pay: "ONLINE",
      skipAdd: true,
    });
    await payByApi(request, token, order.orderNumber);
    await signIn(page, email);
    await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
    await expect(main(page)).toContainText("Online · Paid");
    await page.getByText("Cancel this order").click();
    await expect(page.getByText(/Your payment will be refunded/)).toBeVisible();
    await page.getByRole("button", { name: "Cancel order" }).click();
    await expect(main(page)).toContainText(/Your refund of ₹[\d,]+ has started\./);
    await page.goto(OPEN + "/account/orders");
    await expect(orderCards(page).first()).toContainText("Refund pending");
  });

  test("while being packed it can still be cancelled (owner, 2026-11-13)", async ({
    page,
    request,
  }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    const order = await placeOrderByApi(request, token, addressId, { skipAdd: true });
    await adminOrder(request, order.id, { status: "PROCESSING" });
    await signIn(page, email);
    await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
    await expect(page.getByRole("list", { name: "Order progress" })).toContainText("Packed (done)");
    await page.getByText("Cancel this order").click();
    await page.getByRole("radio", { name: "Other" }).check();
    await page.getByLabel("Anything to add? (needed for Other)").fill("Ordered twice");
    await page.getByRole("button", { name: "Cancel order" }).click();
    await expect(page.getByText("Your order is cancelled.")).toBeVisible();
  });

  test("once shipped: tracking, and no cancelling", async ({ page, request }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    const order = await placeOrderByApi(request, token, addressId, { skipAdd: true });
    await adminOrder(request, order.id, { status: "PROCESSING" });
    // One AWB per order (owner, 2026-11-13): a new one each run.
    const awb = String(Date.now());
    await adminOrder(request, order.id, {
      shipping: {
        carrier: "Delhivery",
        trackingNumber: awb,
        trackingUrl: `https://www.delhivery.com/track/package/${awb}`,
      },
      status: "SHIPPED",
    });
    await signIn(page, email);
    await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
    const progress = page.getByRole("list", { name: "Order progress" });
    await expect(progress).toContainText("Packed (done)");
    await expect(progress).toContainText("Shipped (done)");
    await expect(progress).toContainText("Delivered (not yet)");
    await expect(main(page)).toContainText(`Sent with Delhivery, tracking number ${awb}`);
    // A Delhivery page typed by staff follows Delhivery's own tracking page once
    // Delhivery reports on the parcel (owner, 2026-11-12).
    await expect(main(page).getByRole("link", { name: /Track parcel/ })).toHaveAttribute(
      "href",
      `https://www.delhivery.com/track-v2/package/${awb}`,
    );
    await expect(page.getByText("Cancel this order")).toHaveCount(0);
    // Delhivery is tracked live, directly (the test API's stand-in):
    // the courier's status, expected date and scans (owner, 2026-11-05).
    const live = page.getByRole("region", { name: "Where your parcel is" });
    await expect(live).toContainText("In Transit");
    await expect(live).toContainText("expected by");
    await expect(live.getByRole("listitem")).toHaveCount(2);
    await expect(live).toContainText("Shipment arrived at hub");
  });

  test("an unpaid order can be paid from its page", async ({ page, request }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    const order = await placeOrderByApi(request, token, addressId, {
      pay: "ONLINE",
      skipAdd: true,
    });
    await signIn(page, email);
    await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
    // It doesn't open by itself here.
    await expect(page.locator('iframe[title="Razorpay test payment"]')).toHaveCount(0);
    await page.getByRole("button", { name: /^Pay ₹[\d,]+ now$/ }).click();
    await page
      .frameLocator('iframe[title="Razorpay test payment"]')
      .getByRole("button", { name: "Pay", exact: true })
      .click();
    await expect(main(page)).toContainText("Online · Paid");
    await expect(page.getByRole("heading", { level: 1 }).locator("..")).toContainText("Confirmed");
  });

  test("Buy again goes to checkout with the still-available items only", async ({
    page,
    request,
  }) => {
    const { email, token, addressId } = await shopper(request, "orders");
    // Two products in one order.
    const pony = defaultVariant((await product(request, PONYTAIL)).variants)!;
    await request.post(`${API}/cart/items`, {
      headers: auth(token),
      data: { variantId: pony.id, quantity: 1 },
    });
    const order = await placeOrderByApi(request, token, addressId, { skipAdd: true });
    const ponytail = await product(request, PONYTAIL);
    try {
      await setProductStatus(request, ponytail.id, "INACTIVE");
      await signIn(page, email);
      await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
      await page.getByRole("button", { name: "Buy again" }).click();
      await expect(page).toHaveURL(OPEN + "/checkout?notice=again-skipped");
      await expect(
        page.getByText("Some items from your order couldn't be added", { exact: false }),
      ).toBeVisible();
      await expect(main(page)).toContainText("Classic Straight Clip-in Set");
      const bag = (await (await request.get(`${API}/cart`, { headers: auth(token) })).json()).data;
      expect(bag.lines).toHaveLength(1);
    } finally {
      await setProductStatus(request, ponytail.id, "ACTIVE");
    }
  });

  test("someone else's order is not found; guests sign in first", async ({
    page,
    browser,
    request,
  }) => {
    const { token, addressId } = await shopper(request, "orders");
    const order = await placeOrderByApi(request, token, addressId, { skipAdd: true });

    const guest = await browser.newContext();
    const guestPage = await guest.newPage();
    await guestPage.goto(`${OPEN}/account/orders/${order.orderNumber}`);
    await expect(guestPage).toHaveURL(/\/sign-in\?next=/);
    await guest.close();

    const { email: other } = await shopper(request, "orders.other");
    await signIn(page, other);
    const response = await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
    expect(response?.status()).toBe(404);
  });

  test("the thank-you page links to the order", async ({ page, request }) => {
    const { email } = await shopper(request, "orders");
    await signIn(page, email);
    await page.goto(OPEN + "/checkout?pay=cod");
    await page.getByRole("button", { name: /^Place order/ }).click();
    await expect(page).toHaveURL(/\/checkout\/placed\//);
    await page.getByRole("link", { name: "View your order" }).click();
    await expect(page).toHaveURL(/\/account\/orders\/HC-\d+$/);
  });
});

test("without JavaScript, an order can be cancelled", async ({ browser, request }) => {
  const { email, token, addressId } = await shopper(request, "orders");
  const order = await placeOrderByApi(request, token, addressId, { skipAdd: true });
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await signInWithoutScript(page, email);
  await page.goto(`${OPEN}/account/orders/${order.orderNumber}`);
  await page.getByText("Cancel this order").click();
  await page.getByRole("button", { name: "Cancel order" }).click();
  await expect(main(page).getByRole("heading", { name: "Cancelled" })).toBeVisible();
  await expect(main(page)).toContainText("Reason: Ordered by mistake");
  await context.close();
});

test("with the API down My orders is calm", async ({ page, context }) => {
  await context.addCookies([
    { name: "hc_at", value: "not-a-real-token", url: API_DOWN, httpOnly: true },
  ]);
  const response = await page.goto(API_DOWN + "/account/orders");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "We'll be right back" })).toBeVisible();
});
