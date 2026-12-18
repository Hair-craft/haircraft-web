import { afterEach, describe, expect, it, vi } from "vitest";
import { runInNewContext } from "node:vm";
import {
  allows,
  analyticsAllowed,
  asConsent,
  consentFrom,
  marketingAllowed,
} from "@/lib/analytics/consent";
import { CONSENT_DEFAULTS, consentModeScript, googleConsent } from "@/lib/analytics/consent-mode";
import { gtmHeadScript } from "@/lib/analytics/gtm";
import { cleanReferrer, pageSignal } from "@/lib/analytics/page-signal";
import { allowedSnippets, type TrackerSnippet } from "@/lib/analytics/trackers";

const SHOP = "https://shop.haircraft.in";

/** Runs a <head> snippet in a bare page: returns the dataLayer as plain arrays, and the scripts added. */
function runSnippet(code: string, cookie: string, times = 1) {
  const added: string[] = [];
  const window: Record<string, unknown> = {};
  const document = {
    cookie,
    createElement: () => ({}) as { src?: string },
    getElementsByTagName: () => [
      { parentNode: { insertBefore: (el: { src?: string }) => added.push(el.src ?? "") } },
    ],
  };
  for (let i = 0; i < times; i++) runInNewContext(code, { window, document });
  const layer = (window.dataLayer as unknown[]).map((entry) =>
    typeof entry === "object" && entry !== null && "length" in entry
      ? Array.from(entry as ArrayLike<unknown>)
      : entry,
  );
  return { layer, added };
}

describe("Three choices (Consent Mode v2, 2026-12-01)", () => {
  it("reads Accept all, Analytics only and Reject all", () => {
    expect(consentFrom("hc_consent=analytics")).toBe("analytics");
    expect(asConsent("analytics")).toBe("analytics");
    expect(asConsent("yes")).toBeNull();
    expect([analyticsAllowed("granted"), marketingAllowed("granted")]).toEqual([true, true]);
    expect([analyticsAllowed("analytics"), marketingAllowed("analytics")]).toEqual([true, false]);
    expect([analyticsAllowed("denied"), marketingAllowed(null)]).toEqual([false, false]);
    expect(allows("analytics", "marketing")).toBe(false);
  });

  it("starts only the trackers the choice allows", () => {
    const snippets: TrackerSnippet[] = [
      { id: "g", code: "", purpose: "analytics" },
      { id: "m", code: "", purpose: "marketing" },
    ];
    expect(allowedSnippets(snippets, "granted").map((s) => s.id)).toEqual(["g", "m"]);
    expect(allowedSnippets(snippets, "analytics").map((s) => s.id)).toEqual(["g"]);
    expect(allowedSnippets(snippets, "denied")).toEqual([]);
    expect(allowedSnippets(snippets, null)).toEqual([]);
  });

  it("maps each choice to Google's four consent types", () => {
    expect(googleConsent("granted")).toEqual({
      analytics_storage: "granted",
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
    });
    expect(googleConsent("analytics")).toEqual({
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    expect(Object.values(googleConsent("denied")).every((v) => v === "denied")).toBe(true);
  });
});

describe("Tag Manager snippet: consent first, container once", () => {
  it("sets every type to denied by default, then the stored choice, before gtm.js", () => {
    const { layer, added } = runSnippet(gtmHeadScript("GTM-NXQ5KSD2"), "a=1; hc_consent=analytics");
    expect(layer[0]).toEqual(["consent", "default", CONSENT_DEFAULTS]);
    expect(CONSENT_DEFAULTS).toMatchObject({
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
    expect(layer).toContainEqual(["set", "ads_data_redaction", true]);
    expect(layer).toContainEqual(["set", "url_passthrough", false]);
    const update = layer.findIndex((e) => Array.isArray(e) && e[1] === "update");
    const start = layer.findIndex((e) => (e as { event?: string }).event === "gtm.js");
    expect(layer[update]).toEqual(["consent", "update", googleConsent("analytics")]);
    expect(update).toBeLessThan(start);
    expect(added).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-NXQ5KSD2"]);
  });

  it("Accept all grants the ad types too; never loads the container twice", () => {
    const { layer, added } = runSnippet(gtmHeadScript("GTM-NXQ5KSD2"), "hc_consent=granted", 2);
    expect(layer).toContainEqual(["consent", "update", googleConsent("granted")]);
    expect(layer.filter((e) => Array.isArray(e) && e[1] === "default")).toHaveLength(1);
    expect(layer.filter((e) => (e as { event?: string }).event === "gtm.js")).toHaveLength(1);
    expect(added).toHaveLength(1);
  });

  it("no stored choice: stays denied", () => {
    const { layer } = runSnippet(consentModeScript(), "");
    expect(layer).toContainEqual(["consent", "update", googleConsent("denied")]);
  });
});

describe("What GA4 may see (Consent Mode v2 review)", () => {
  it("Analytics only is labelled; referrers and titles are cleaned", () => {
    const signal = pageSignal(`${SHOP}/shop?page=2&email=a%40b.in`, "hc_consent=analytics", {
      title: "Shop all | Hair Craft",
      referrer: `${SHOP}/checkout/placed/HC-100041`,
    });
    expect(signal.consent_status).toBe("analytics_only");
    expect(signal.page_location).toBe(`${SHOP}/private-page`);
    expect(signal.page_title).toBe("Private page");
    expect(signal.page_referrer).toBe(`${SHOP}/checkout/placed`);
    expect(cleanReferrer(`${SHOP}/checkout/placed/HC-100041?t=secret`, SHOP)).toBe(
      `${SHOP}/private-page`,
    );
    expect(cleanReferrer(`${SHOP}/concern/baldness`, SHOP)).toBe(`${SHOP}/private-page`);
    expect(cleanReferrer("https://www.google.com/search?q=bald+patch", SHOP)).toBe(
      "https://www.google.com/",
    );
    expect(
      pageSignal(`${SHOP}/shop`, "hc_consent=granted", { title: "Toppers for thinning hair" })
        .page_title,
    ).toBe("HairCraft");
  });
});

describe("Signals and events by choice", () => {
  afterEach(() => vi.unstubAllGlobals());

  const page = (cookie: string, href = `${SHOP}/shop`) => {
    const layer: unknown[] = [];
    const gtag = vi.fn();
    const fbq = vi.fn();
    const url = new URL(href);
    vi.stubGlobal("document", { cookie, referrer: "", title: "Shop | Hair Craft" });
    vi.stubGlobal("location", { href, pathname: url.pathname, search: url.search });
    vi.stubGlobal("window", { dataLayer: layer, gtag, fbq });
    vi.stubGlobal("dataLayer", layer);
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("hcMetaDataset", "live");
    return { layer, gtag, fbq };
  };

  it("one hc_page per page, with the cleaned address set on Google tags", async () => {
    const { signalPage, resetPageSignals } = await import("@/lib/analytics/page-signal");
    resetPageSignals();
    const { layer, gtag } = page("hc_consent=analytics");
    expect(signalPage()).toBe(true);
    expect(signalPage()).toBe(false);
    expect(layer).toHaveLength(1);
    expect(gtag).toHaveBeenCalledWith("set", {
      page_location: `${SHOP}/shop`,
      page_referrer: "",
      page_title: "Shop | Hair Craft",
    });
  });

  it("Reject all: nothing at all", async () => {
    const { signalPage, resetPageSignals } = await import("@/lib/analytics/page-signal");
    resetPageSignals();
    const { layer } = page("hc_consent=denied");
    expect(signalPage()).toBe(false);
    expect(layer).toHaveLength(0);
  });

  it("Analytics only: GA4 e-commerce goes to Tag Manager, Meta gets nothing", async () => {
    const { trackViewContent } = await import("@/lib/analytics/meta-shop-events");
    const { layer, fbq } = page("hc_consent=analytics");
    const beacon = vi.fn();
    vi.stubGlobal("navigator", { sendBeacon: beacon });
    expect(
      trackViewContent({
        sku: "TOP-14",
        unitPrice: 5900,
        slug: "silk-topper",
        name: "Silk Topper",
      }),
    ).not.toBeNull();
    expect(layer).toContainEqual(expect.objectContaining({ event: "view_item" }));
    expect(fbq).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
  });
});
