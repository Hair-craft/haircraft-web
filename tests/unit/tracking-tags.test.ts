import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { keepTracking, trackingOnly, withoutTracking } from "@/lib/seo/params";

// Ad and campaign tags survive a tidied address (management review, 2026-12-28).
describe("ad and campaign tags", () => {
  const asked = {
    utm_source: "meta",
    utm_campaign: "winter sale",
    fbclid: "IwAR0abc",
    gclid: "Cj0KCQ",
    meta_test: "TEST1",
    sort: "price-asc",
    page: "2",
  };

  it("splits the tags from the view's own parameters", () => {
    expect(trackingOnly(asked)).toEqual({
      utm_source: "meta",
      utm_campaign: "winter sale",
      fbclid: "IwAR0abc",
      gclid: "Cj0KCQ",
    });
    expect(withoutTracking(asked)).toEqual({ sort: "price-asc", page: "2" });
  });

  it("adds them back after the tidy address, encoded", () => {
    expect(keepTracking("/shop", asked)).toBe(
      "/shop?utm_source=meta&utm_campaign=winter+sale&fbclid=IwAR0abc&gclid=Cj0KCQ",
    );
    expect(keepTracking("/product/x?variant=HC-1", { fbclid: "a" })).toBe(
      "/product/x?variant=HC-1&fbclid=a",
    );
    expect(keepTracking("/shop", { sort: "new" })).toBe("/shop");
  });

  it("is used by every page that tidies its address", () => {
    const listing = readFileSync("src/components/listing/listing-page.tsx", "utf8");
    const product = readFileSync("src/app/(shop)/product/[slug]/page.tsx", "utf8");
    for (const source of [listing, product])
      for (const call of source.match(/redirect\((?!\s*keepTracking)[^)]*\)/g) ?? [])
        expect.fail(`redirect without the ad tags: ${call}`);
    expect(product).toMatch(/key !== "variant" && !isTrackingParam\(key\)/);
    expect(listing).toMatch(/const params = withoutTracking\(asked\)/);
  });
});
