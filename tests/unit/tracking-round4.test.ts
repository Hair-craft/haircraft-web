import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isPrivatePage, isSensitiveProduct, keptParams } from "@/lib/analytics/privacy";
import {
  resetShopEventsForTests,
  trackAddToCart,
  trackInitiateCheckout,
  trackPurchase,
} from "@/lib/analytics/meta-shop-events";
import { pageSignal } from "@/lib/analytics/page-signal";
import { metaPixelScript } from "@/lib/analytics/meta-pixel";

const SHOP = "https://shop.haircraft.in";

describe("Consultant review round 4 (storefront)", () => {
  it("approved pages only; sensitive words and personal data make a page private", () => {
    for (const page of [
      "/",
      "/shop",
      "/shop/hair-toppers",
      "/product/silk-base-topper?variant=A",
      "/cart",
      "/checkout",
      "/checkout/placed/HC-100041",
      "/wishlist",
      "/faq",
      "/guides",
    ])
      expect(isPrivatePage(page)).toBe(false);
    for (const page of [
      "/product/receding-hairline-topper",
      "/shop/medical-wigs",
      "/something-new",
      "/concern/styling",
      "/account/orders",
      "/sign-in",
      "/product/a?utm_source=priya%40example.com",
      "/product/a?utm_content=9812345678",
      "/product/a?next=%2Fwishlist",
    ])
      expect(isPrivatePage(page)).toBe(true);
    expect(
      keptParams(new URLSearchParams("utm_campaign=Diwali sale!&variant=X&fbclid=y")).toString(),
    ).toBe("variant=X");
  });

  it("the page signal for Tag Manager uses the same rules", () => {
    expect(pageSignal(`${SHOP}/product/receding-hairline-topper`, "").page_private).toBe(true);
  });

  it("the Pixel snippet says which dataset it is", () => {
    expect(metaPixelScript("1606731131211091")).toContain("window.hcMetaDataset='live';");
    expect(metaPixelScript("9000000000000001", "test")).toContain("window.hcMetaDataset='test';");
  });

  describe("events", () => {
    let fbq: ReturnType<typeof vi.fn>;
    beforeEach(() => {
      fbq = vi.fn();
      vi.stubGlobal("fbq", fbq);
      vi.stubGlobal("hcMetaDataset", "live");
      vi.stubGlobal("document", { cookie: "hc_consent=granted" });
      vi.stubGlobal("location", { pathname: "/shop", search: "", href: `${SHOP}/shop` });
      vi.stubGlobal("navigator", { sendBeacon: () => true });
      vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined });
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      resetShopEventsForTests();
    });

    it("leaves sensitive products out of AddToCart, checkout and Purchase", () => {
      expect(isSensitiveProduct("receding-hairline-topper")).toBe(true);
      expect(
        trackAddToCart({
          sku: "HC-RH-1",
          quantity: 1,
          unitPrice: 3000,
          slug: "receding-hairline-topper",
        }),
      ).toBeNull();
      const mixed = [
        { sku: "HC-RH-1", quantity: 1, unitPrice: 3000, name: "Receding hairline topper" },
        { sku: "HC-SB-1", quantity: 1, unitPrice: 3000, name: "Silk base topper" },
      ];
      trackInitiateCheckout(mixed, 6000);
      expect(fbq.mock.calls[0][2]).toMatchObject({ content_ids: ["HC-SB-1"], value: 6000 });
      trackPurchase("HC-100041", [mixed[0]], 3000);
      expect(fbq.mock.calls[1][2]).toEqual({ value: 3000, currency: "INR" });
    });

    it("a test order never sends a production Purchase, also when revisited later", () => {
      expect(
        trackPurchase("HC-100050", [{ sku: "HC-SB-1", quantity: 1, unitPrice: 3000 }], 3000, {
          testOrder: true,
        }),
      ).toBeNull();
      expect(fbq).not.toHaveBeenCalled();
    });

    it("rejects items whose combined value is over ₹1 crore", () => {
      expect(trackAddToCart({ sku: "A", quantity: 100, unitPrice: 100_001 })).toBeNull();
    });
  });
});
