import { afterEach, describe, expect, it } from "vitest";
import { setFetchForTests } from "@/lib/api/client";
import { getSiteAssets, listingCompare, siteSrc } from "@/lib/api/site-assets";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const banner = {
  kind: "image",
  url: "https://cdn.test/hc/site/hero-stylist-desktop/1/image.webp",
  width: 3360,
  height: 1890,
  format: "webp",
  bytes: 500_000,
} as const;

describe("Site images on the shop (owner, 2026-12-08)", () => {
  afterEach(() => setFetchForTests(null));

  it("reads the replaced files from the API", async () => {
    const asked: string[] = [];
    setFetchForTests(async (url) => {
      asked.push(String(url));
      return json({
        success: true,
        data: { assets: { "hero-stylist-desktop": banner, logo: null } },
      });
    });
    const assets = await getSiteAssets();
    expect(asked[0]).toContain("/site-assets");
    expect(siteSrc(assets, "hero-stylist-desktop", "/images/home/hero-banner-desktop.webp")).toBe(
      banner.url,
    );
    // Not replaced: the shop's own file.
    expect(siteSrc(assets, "logo", "/images/logo.png")).toBe("/images/logo.png");
    expect(siteSrc(assets, "story", "/images/home/story.webp")).toBe("/images/home/story.webp");
  });

  it("keeps the built-in files when the API is down or older", async () => {
    setFetchForTests(async () => json({ success: false, message: "Not found" }, 404));
    expect(await getSiteAssets()).toEqual({});
    setFetchForTests(async () => json({ success: false, message: "Down" }, 503));
    expect(await getSiteAssets()).toEqual({});
  });

  it("never puts a video where a picture goes", () => {
    const assets = { story: { ...banner, kind: "video" as const, url: "https://cdn.test/v.mp4" } };
    expect(siteSrc(assets, "story", "/images/home/story.webp")).toBe("/images/home/story.webp");
    expect(siteSrc(assets, "story", "/x.mp4", "video")).toBe("https://cdn.test/v.mp4");
  });

  it("shows a listing page's before / after only when both photos are there", () => {
    const id = "8431ea7d-c0a5-4966-8da3-1de30fb2b284";
    const photo = (url: string) => ({ ...banner, url });
    expect(listingCompare({}, id)).toBeNull();
    expect(listingCompare({ [`listing-${id}-before`]: photo("b.webp") }, id)).toBeNull();
    expect(
      listingCompare(
        { [`listing-${id}-before`]: photo("b.webp"), [`listing-${id}-after`]: photo("a.webp") },
        id,
      ),
    ).toEqual({ before: "b.webp", after: "a.webp" });
    expect(listingCompare({ [`listing-${id}-before`]: photo("b.webp") }, undefined)).toBeNull();
  });
});
