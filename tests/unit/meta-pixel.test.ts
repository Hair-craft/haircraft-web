import { describe, expect, it } from "vitest";
import { metaPixelNoscriptSrc, metaPixelScript } from "@/lib/analytics/meta-pixel";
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

  it("uses Meta's snippet: PageView queued at once, the library fetched after load", () => {
    const script = metaPixelScript("1606731131211091");
    expect(script).toContain("https://connect.facebook.net/en_US/fbevents.js");
    expect(script).toContain("fbq('init','1606731131211091');fbq('track','PageView');");
    expect(script).toContain("addEventListener('load'");
    expect(script).not.toContain("haircraft");
    expect(metaPixelNoscriptSrc("1606731131211091")).toBe(
      "https://www.facebook.com/tr?id=1606731131211091&ev=PageView&noscript=1",
    );
    expect(() => metaPixelScript("BAD")).toThrow();
  });

  it("runs in a page: fbq queues the calls before the library arrives", () => {
    const queued: unknown[] = [];
    const doc = {
      readyState: "loading",
      createElement: () => ({}),
      getElementsByTagName: () => [{ parentNode: { insertBefore: () => queued.push("lib") } }],
    };
    const win: Record<string, unknown> = { addEventListener: () => undefined };
    new Function(
      "window",
      "document",
      "fbq",
      metaPixelScript("1606731131211091").replace(/fbq\(/g, "window.fbq("),
    )(win, doc);
    const fbq = win.fbq as { queue: unknown[][] };
    expect(fbq.queue.map((args) => [...args])).toEqual([
      ["init", "1606731131211091"],
      ["track", "PageView"],
    ]);
    expect(queued).toEqual([]);
  });
});
