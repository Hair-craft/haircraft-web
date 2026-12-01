import { afterEach, describe, expect, it, vi } from "vitest";
import { metaPixelNoscriptSrc, metaPixelScript } from "@/lib/analytics/meta-pixel";
import {
  isPrivatePage,
  newEventId,
  resetPageViewsForTests,
  trackMetaEvent,
  trackPageView,
} from "@/lib/analytics/meta-events";
import { ConfigError, parseSettings } from "@/lib/env";

describe("Meta Pixel (owner, 2026-11-30)", () => {
  it("is off unless META_PIXEL_ID is set, and takes only a pixel ID", () => {
    expect(parseSettings({ NODE_ENV: "production" }).metaPixelId).toBeNull();
    expect(
      parseSettings({ NODE_ENV: "production", META_PIXEL_ID: " 1606731131211091 " }).metaPixelId,
    ).toBe("1606731131211091");
    expect(() =>
      parseSettings({ NODE_ENV: "production", META_PIXEL_ID: "1606');alert(1);//" }),
    ).toThrow(ConfigError);
  });

  it("uses Meta's snippet: the pixel started at once, the library fetched after load", () => {
    const script = metaPixelScript("1606731131211091");
    expect(script).toContain("https://connect.facebook.net/en_US/fbevents.js");
    expect(script).toContain(
      "fbq('set','autoConfig',false,'1606731131211091');fbq('init','1606731131211091');",
    );
    // PageViews come from MetaPixelPageViews (with event IDs), not from the snippet or from
    // Meta's own page-change tracking.
    expect(script).not.toContain("PageView");
    expect(script).toContain("n.disablePushState=!0");
    expect(script).toContain("addEventListener('load'");
    expect(script).not.toContain("haircraft");
    expect(metaPixelNoscriptSrc("1606731131211091")).toBe(
      "https://www.facebook.com/tr?id=1606731131211091&ev=PageView&noscript=1",
    );
    expect(() => metaPixelScript("BAD")).toThrow();
  });

  it("runs in a page: fbq queues the start before the library arrives, page tracking off", () => {
    const inserted: unknown[] = [];
    const doc = {
      readyState: "loading",
      createElement: () => ({}),
      getElementsByTagName: () => [{ parentNode: { insertBefore: () => inserted.push("lib") } }],
    };
    const win: Record<string, unknown> = { addEventListener: () => undefined };
    new Function(
      "window",
      "document",
      "fbq",
      metaPixelScript("1606731131211091").replace(/fbq\(/g, "window.fbq("),
    )(win, doc);
    const fbq = win.fbq as { queue: unknown[][]; disablePushState: boolean };
    expect(fbq.queue.map((args) => [...args])).toEqual([
      ["set", "autoConfig", false, "1606731131211091"],
      ["init", "1606731131211091"],
    ]);
    expect(fbq.disablePushState).toBe(true);
    expect(inserted).toEqual([]);
  });
});

describe("Meta Pixel page views with event IDs (owner, 2026-11-30)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetPageViewsForTests();
  });

  it("gives every event its own ID", () => {
    const ids = new Set(Array.from({ length: 50 }, () => newEventId()));
    expect(ids.size).toBe(50);
  });

  it("sends nothing when the pixel is off", () => {
    expect(trackMetaEvent("PageView")).toBeNull();
    expect(trackPageView("/shop")).toBeNull();
  });

  it("sends one PageView per page, each with its own event ID", () => {
    const fbq = vi.fn();
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    vi.stubGlobal("location", { pathname: "/", search: "" });
    const first = trackPageView("/");
    expect(trackPageView("/")).toBeNull(); // the same page again: React re-running the effect
    const second = trackPageView("/product/silk-base-topper-fringe-9x13");
    const third = trackPageView("/shop?page=2");
    expect(fbq.mock.calls).toEqual([
      ["track", "PageView", {}, { eventID: first }],
      ["track", "PageView", {}, { eventID: second }],
      ["track", "PageView", {}, { eventID: third }],
    ]);
    expect(new Set([first, second, third]).size).toBe(3);
  });

  it("counts a page again after the visitor has been somewhere else (back button)", () => {
    const fbq = vi.fn();
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    vi.stubGlobal("location", { pathname: "/shop", search: "" });
    trackPageView("/shop");
    trackPageView("/product/a");
    trackPageView("/shop");
    expect(fbq).toHaveBeenCalledTimes(3);
  });

  it("sends nothing on hair-concern, hair-loss and search pages", () => {
    const fbq = vi.fn();
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    for (const page of [
      "/concern/baldness",
      "/concern/hair-line-thining",
      "/concern/styling",
      "/guides/hair-toppers-for-thinning-hair",
      "/search?q=bald+patch",
      "/search",
      "/shop?q=topper",
    ]) {
      expect(isPrivatePage(page)).toBe(true);
      expect(trackPageView(page)).toBeNull();
    }
    expect(fbq).not.toHaveBeenCalled();
  });

  it("still counts ordinary pages", () => {
    for (const page of [
      "/",
      "/shop",
      "/shop/crown-hair-topper?page=2",
      "/product/silk-base-topper-fringe-9x13",
      "/product/male-hair-patch",
      "/guides/wedding-hair-length-and-volume",
    ])
      expect(isPrivatePage(page)).toBe(false);
  });

  it("sends no other event while the visitor is on a private page", () => {
    const fbq = vi.fn();
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    vi.stubGlobal("location", { pathname: "/concern/baldness", search: "" });
    expect(trackMetaEvent("AddToCart", { value: 399, currency: "INR" })).toBeNull();
    vi.stubGlobal("location", { pathname: "/product/a", search: "" });
    expect(trackMetaEvent("AddToCart", { value: 399, currency: "INR" })).not.toBeNull();
    expect(fbq).toHaveBeenCalledTimes(1);
  });
});
