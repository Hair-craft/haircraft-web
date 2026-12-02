import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackMetaEvent } from "@/lib/analytics/meta-events";
import {
  itemParams,
  itemsOk,
  pushDataLayer,
  resetShopEventsForTests,
  trackAddPaymentInfo,
} from "@/lib/analytics/meta-shop-events";
import { cleanPageUrl } from "@/lib/analytics/meta-relay";
import { receiptCookieName, receiptOrder } from "@/lib/checkout/receipt";
import { needsSession } from "@/proxy";

const SHOP = "https://shop.haircraft.in";

describe("Consultant review 2026-12-01: consent, test sessions, validation", () => {
  let fbq: ReturnType<typeof vi.fn>;
  let beacons: string[];
  const browser = (cookie: string) => {
    vi.stubGlobal("document", { cookie });
    vi.stubGlobal("hcMetaDataset", cookie.includes("hc_meta_test") ? "test" : "live");
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("location", { pathname: "/product/a", search: "", href: `${SHOP}/product/a` });
    vi.stubGlobal("navigator", {
      sendBeacon: (_url: string, blob: Blob) => {
        void blob.text().then((b) => beacons.push(b));
        return true;
      },
    });
    vi.stubGlobal("dataLayer", []);
  };
  beforeEach(() => {
    fbq = vi.fn();
    beacons = [];
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    resetShopEventsForTests();
  });

  it("sends nothing without consent, checked before every event (not only by the banner)", async () => {
    browser("");
    expect(trackMetaEvent("PageView")).toBeNull();
    browser("hc_consent=denied");
    expect(trackMetaEvent("PageView")).toBeNull();
    await new Promise((r) => setTimeout(r, 0));
    expect(fbq).not.toHaveBeenCalled();
    expect(beacons).toEqual([]);
    expect(pushDataLayer("view_item", {}, "e-1")).toBe(false);
  });

  it("in a test session: only the testing dataset's Pixel, no GA4 e-commerce; the server gets it as test", async () => {
    browser("hc_consent=granted; hc_meta_test=TEST82209.9999999999.abcdefghijklmnopqrstuvwxyz012");
    // The live Pixel loaded (the session began on this page): nothing goes into it.
    vi.stubGlobal("hcMetaDataset", "live");
    expect(trackMetaEvent("PageView")).not.toBeNull();
    expect(fbq).not.toHaveBeenCalled();
    // The testing dataset's Pixel: the event goes there.
    vi.stubGlobal("hcMetaDataset", "test");
    trackMetaEvent("PageView");
    expect(fbq).toHaveBeenCalledTimes(1);
    await new Promise((r) => setTimeout(r, 0));
    fbq.mockClear();
    beacons.length = 0;
    vi.stubGlobal("hcMetaDataset", "live");
    expect(trackMetaEvent("PageView")).not.toBeNull();
    await new Promise((r) => setTimeout(r, 0));
    expect(fbq).not.toHaveBeenCalled();
    expect(beacons).toHaveLength(1); // to /bff/signal, which marks it with the test code
    expect(pushDataLayer("purchase", {}, "e-1")).toBe(false);
  });

  it("validates items as the API does: complimentary items yes, bad quantities or SKUs no", () => {
    expect(itemsOk([{ sku: "GIFT-1", quantity: 1, unitPrice: "0.00" }])).toBe(true);
    expect(itemsOk([{ sku: "A", quantity: 101, unitPrice: 10 }])).toBe(false);
    expect(itemsOk([{ sku: "A", quantity: 1.5, unitPrice: 10 }])).toBe(false);
    expect(itemsOk([{ sku: "bad sku", quantity: 1, unitPrice: 10 }])).toBe(false);
    expect(itemsOk([{ sku: "A", quantity: 1, unitPrice: -1 }])).toBe(false);
    expect(itemsOk([{ sku: "A", quantity: 1, unitPrice: 10 }], 10_000_001)).toBe(false);
    expect(itemsOk([])).toBe(false);
    // The same SKU on two lines is listed once in content_ids.
    expect(
      itemParams([
        { sku: "A", quantity: 1, unitPrice: 10 },
        { sku: "A", quantity: 2, unitPrice: 10 },
      ]).content_ids,
    ).toEqual(["A"]);
  });

  it("AddPaymentInfo once per order (sent when Razorpay hands back a payment or a failed try)", () => {
    browser("hc_consent=granted");
    expect(trackAddPaymentInfo("6399.00", "HC-100001")).not.toBeNull();
    expect(trackAddPaymentInfo("6399.00", "hc-100001")).toBeNull();
    expect(trackAddPaymentInfo("10.00", "HC-100002")).not.toBeNull();
    expect(fbq).toHaveBeenCalledTimes(2);
  });

  it("server copies use the order page's address without the order number", () => {
    expect(cleanPageUrl(new URL(`${SHOP}/checkout/placed/HC-100001`))).toBe(
      `${SHOP}/checkout/placed`,
    );
  });

  it("guest order codes leave the address for a server-only cookie (order access links)", () => {
    expect(receiptOrder("/checkout/placed/hc-100041")).toBe("HC-100041");
    expect(receiptOrder("/checkout/placed/HC-1/x")).toBeNull();
    expect(receiptCookieName("hc-100041")).toBe("hc_receipt_HC-100041");
    const code = "a1".repeat(24);
    const none = new URLSearchParams();
    // With the code in its cookie, the plain order page needs no sign-in…
    expect(
      needsSession("/checkout/placed/HC-100041", none, (n) =>
        n === "hc_receipt_HC-100041" ? code : undefined,
      ),
    ).toBe(false);
    // …another order's cookie doesn't open it.
    expect(
      needsSession("/checkout/placed/HC-100042", none, (n) =>
        n === "hc_receipt_HC-100041" ? code : undefined,
      ),
    ).toBe(true);
  });
});

describe("Tag Manager page signal (consultant's questions, 2026-12-01)", () => {
  it("public and private pages, and a test session", async () => {
    const { pageSignal } = await import("@/lib/analytics/page-signal");
    expect(pageSignal(`${SHOP}/shipping?utm_source=ig&fbclid=x`, "hc_consent=granted")).toEqual({
      event: "hc_page",
      page_private: false,
      page_location: `${SHOP}/shipping?utm_source=ig`,
      page_referrer: "",
      page_title: "",
      consent_status: "granted",
      meta_test_session: false,
    });
    expect(
      pageSignal(
        `${SHOP}/concern/baldness`,
        "hc_consent=granted; hc_meta_test=TEST82209.9999999999.abcdefghijklmnopqrstuvwxyz012",
      ),
    ).toEqual({
      event: "hc_page",
      page_private: true,
      page_location: `${SHOP}/private-page`,
      page_referrer: "",
      page_title: "Private page",
      consent_status: "granted",
      meta_test_session: true,
    });
    expect(pageSignal(`${SHOP}/checkout/placed/HC-100041`, "").page_location).toBe(
      `${SHOP}/checkout/placed`,
    );
  });
});
