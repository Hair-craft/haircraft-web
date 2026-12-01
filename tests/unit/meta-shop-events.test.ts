import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isPrivatePage } from "@/lib/analytics/meta-events";
import {
  itemParams,
  resetShopEventsForTests,
  trackAddPaymentInfo,
  trackAddToCart,
  trackAddToWishlist,
  trackInitiateCheckout,
  trackPurchase,
  trackViewContent,
} from "@/lib/analytics/meta-shop-events";

describe("Meta shop events (owner, 2026-11-30: pay, wishlist, every page)", () => {
  let fbq: ReturnType<typeof vi.fn>;
  let store: Record<string, string>;
  const at = (pathname: string, search = "") => vi.stubGlobal("location", { pathname, search });

  beforeEach(() => {
    fbq = vi.fn();
    store = {};
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => (store[k] = v),
    });
    at("/product/silk-base-topper-fringe-9x13");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShopEventsForTests();
  });

  const sent = () => fbq.mock.calls.map((c) => [c[1], c[2]]);

  it("describes items by SKU, quantity and price in rupees; never by name", () => {
    expect(
      itemParams([
        { sku: "TOP-9X13", quantity: 2, unitPrice: "6399.00" },
        { sku: "COMB-1", quantity: 1, unitPrice: 399 },
      ]),
    ).toEqual({
      content_type: "product",
      content_ids: ["TOP-9X13", "COMB-1"],
      contents: [
        { id: "TOP-9X13", quantity: 2, item_price: 6399 },
        { id: "COMB-1", quantity: 1, item_price: 399 },
      ],
      num_items: 3,
      value: 13197,
      currency: "INR",
    });
  });

  it("sends ViewContent, AddToCart, AddToWishlist and AddPaymentInfo, each with an event ID", () => {
    trackViewContent({ sku: "TOP-9X13", unitPrice: "6399.00" });
    trackAddToCart({ sku: "TOP-9X13", quantity: 1, unitPrice: "6399.00" });
    trackAddToWishlist("6f1c0a52-1111-4222-8333-944455556666");
    at("/checkout/placed/HC-100001");
    trackAddPaymentInfo("6399.00", "HC-100001");
    expect(sent().map(([name]) => name)).toEqual([
      "ViewContent",
      "AddToCart",
      "AddToWishlist",
      "AddPaymentInfo",
    ]);
    expect(fbq.mock.calls[2][2]).toEqual({
      content_type: "product_group",
      content_ids: ["6f1c0a52-1111-4222-8333-944455556666"],
      currency: "INR",
    });
    expect(fbq.mock.calls[3][2]).toEqual({ value: 6399, currency: "INR" });
    for (const call of fbq.mock.calls) expect(call[3].eventID).toMatch(/.{8,}/);
  });

  it("counts InitiateCheckout once for the same bag (the summary is on the page twice)", () => {
    at("/checkout");
    const bag = [{ sku: "TOP-9X13", quantity: 1, unitPrice: "6399.00" }];
    expect(trackInitiateCheckout(bag, "6399.00")).not.toBeNull();
    expect(trackInitiateCheckout(bag, "6399.00")).toBeNull();
    expect(trackInitiateCheckout(bag, "5759.10")).not.toBeNull(); // a coupon changed the total
    expect(trackInitiateCheckout(null, undefined, 2)).not.toBeNull(); // Magic Checkout
    expect(fbq.mock.calls[2][2]).toEqual({ num_items: 2, currency: "INR" });
  });

  it("sends Purchase once per order, with a fixed event ID", () => {
    at("/checkout/placed/HC-100001");
    const items = [{ sku: "TOP-9X13", quantity: 1, unitPrice: "6399.00" }];
    expect(trackPurchase("HC-100001", items, "6399.00")).toBe("purchase-HC-100001");
    expect(trackPurchase("hc-100001", items, "6399.00")).toBeNull(); // reload, or Magic + page
    expect(trackPurchase("HC-100002", items, "6399.00")).toBe("purchase-HC-100002");
    expect(fbq.mock.calls[0]).toEqual([
      "track",
      "Purchase",
      expect.objectContaining({ value: 6399, currency: "INR", content_ids: ["TOP-9X13"] }),
      { eventID: "purchase-HC-100001" },
    ]);
    expect(fbq).toHaveBeenCalledTimes(2);
  });

  it("sends nothing on private pages, including a guest's order link", () => {
    for (const [path, search] of [
      ["/checkout/placed/HC-100001", "?t=" + "a".repeat(48)],
      ["/concern/baldness", ""],
      ["/sign-in", "?next=%2Fconcern%2Fbaldness"],
    ]) {
      at(path, search);
      expect(trackPurchase("HC-100009", [], "1.00")).toBeNull();
      expect(trackAddToCart({ sku: "X", quantity: 1, unitPrice: 1 })).toBeNull();
    }
    expect(fbq).not.toHaveBeenCalled();
  });

  it("knows which addresses are private", () => {
    expect(isPrivatePage("/checkout/placed/HC-100001?t=abc")).toBe(true);
    expect(isPrivatePage("/sign-in?next=%2Fconcern%2Fbaldness")).toBe(true);
    expect(isPrivatePage("/sign-in?next=%2Fguides%2Fhair-toppers-for-thinning-hair")).toBe(true);
    expect(isPrivatePage("/reset-password?token=abc")).toBe(true);
    // Sign-in and account pages are private on both sides (the consultant's review, 2026-12-01).
    expect(isPrivatePage("/sign-in?next=%2Fwishlist")).toBe(true);
    expect(isPrivatePage("/account/orders")).toBe(true);
    expect(isPrivatePage("/wishlist")).toBe(false);
    expect(isPrivatePage("/checkout/placed/HC-100001")).toBe(false);
    expect(isPrivatePage("/product/silk-base-topper-fringe-9x13?variant=TOP-9X13")).toBe(false);
  });

  it("InitiateCheckout from Magic Checkout carries the items and value (consultant's audit)", () => {
    at("/product/silk-base-topper-fringe-9x13");
    trackInitiateCheckout([{ sku: "HC-SBHT-9X13-B-25", quantity: 2, unitPrice: "3000.00" }]);
    expect(fbq.mock.calls[0][2]).toEqual({
      content_type: "product",
      content_ids: ["HC-SBHT-9X13-B-25"],
      contents: [{ id: "HC-SBHT-9X13-B-25", quantity: 2, item_price: 3000 }],
      num_items: 2,
      value: 6000,
      currency: "INR",
    });
  });
});

describe("Tag Manager dataLayer, GA4 e-commerce (owner, 2026-11-30)", () => {
  let layer: unknown[];
  let fbq: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    layer = [];
    fbq = vi.fn();
    vi.stubGlobal("dataLayer", layer);
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined });
    vi.stubGlobal("location", { pathname: "/product/a", search: "" });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShopEventsForTests();
  });

  it("pushes each event in GA4's format with Meta's event ID, clearing ecommerce first", () => {
    const id = trackAddToCart({ sku: "TOP-9X13", quantity: 1, unitPrice: "6399.00" });
    expect(layer).toEqual([
      { ecommerce: null },
      {
        event: "add_to_cart",
        event_id: id,
        page_private: false,
        ecommerce: {
          currency: "INR",
          value: 6399,
          items: [{ item_id: "TOP-9X13", price: 6399, quantity: 1 }],
        },
      },
    ]);
    expect(fbq.mock.calls[0][3]).toEqual({ eventID: id });
  });

  it("names the events as GA4 does, and Purchase carries the order number", () => {
    const items = [{ sku: "TOP-9X13", quantity: 1, unitPrice: "6399.00" }];
    trackViewContent({ sku: "TOP-9X13", unitPrice: "6399.00" });
    trackAddToWishlist("p-1");
    trackInitiateCheckout(items);
    trackAddPaymentInfo("6399.00", "HC-100001");
    trackPurchase("HC-100001", items, "6399.00");
    const events = layer.filter((e) => (e as { event?: string }).event) as {
      event: string;
      event_id: string;
      ecommerce: Record<string, unknown>;
    }[];
    expect(events.map((e) => e.event)).toEqual([
      "view_item",
      "add_to_wishlist",
      "begin_checkout",
      "add_payment_info",
      "purchase",
    ]);
    expect(events[4].event_id).toBe("purchase-HC-100001");
    expect(events[4].ecommerce).toMatchObject({ transaction_id: "HC-100001", value: 6399 });
  });

  it("still tells Tag Manager on a private page, marked so it can be left out; Meta gets nothing", () => {
    vi.stubGlobal("location", { pathname: "/checkout/placed/HC-100002", search: "?t=abc" });
    expect(
      trackPurchase("HC-100002", [{ sku: "COMB-1", quantity: 1, unitPrice: "10.00" }], "10.00"),
    ).toBe("purchase-HC-100002");
    expect(fbq).not.toHaveBeenCalled();
    expect(layer[1]).toMatchObject({ event: "purchase", page_private: true });
  });
});
