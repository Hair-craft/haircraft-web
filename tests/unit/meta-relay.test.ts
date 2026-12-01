import { afterEach, describe, expect, it, vi } from "vitest";
import { trackMetaEvent } from "@/lib/analytics/meta-events";
import { clickId, relayPayload } from "@/lib/analytics/meta-relay";

const SHOP = "https://shop.haircraft.in";
const NOW = 1_796_000_000_000;
const client = { ip: "49.36.1.2", userAgent: "Mozilla/5.0" };
const none = { fbp: null, fbc: null };

describe("Meta Conversions API relay (owner, 2026-11-30)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("relays a known event from this shop's own page, with what the server saw", () => {
    expect(
      relayPayload(
        {
          name: "AddToCart",
          eventId: "e-1",
          url: `${SHOP}/product/a?variant=X&fbclid=IwAR1&sort=new&utm_source=ig&color=Black#reviews`,
          time: 1_796_000_000,
          custom: { value: 3000, currency: "INR" },
        },
        SHOP,
        client,
        { fbp: "fb.1.1.2", fbc: null },
        NOW,
      ),
    ).toEqual({
      consent: "granted",
      events: [
        {
          name: "AddToCart",
          eventId: "e-1",
          url: `${SHOP}/product/a?variant=X&sort=new&utm_source=ig`,
          time: 1_796_000_000,
          custom: { value: 3000, currency: "INR" },
        },
      ],
      client: {
        ip: "49.36.1.2",
        userAgent: "Mozilla/5.0",
        fbp: "fb.1.1.2",
        fbc: `fb.1.${NOW}.IwAR1`,
      },
    });
  });

  it("relays nothing for private pages, other sites or unknown events", () => {
    const base = { name: "PageView", eventId: "e-1", custom: {} };
    for (const url of [
      `${SHOP}/concern/baldness`,
      `${SHOP}/search?q=bald`,
      `${SHOP}/checkout/placed/HC-100001?t=abc`,
      "https://evil.example/",
      "not a url",
    ])
      expect(relayPayload({ ...base, url }, SHOP, client, none, NOW)).toBeNull();
    expect(relayPayload({ ...base, name: "Lead", url: SHOP }, SHOP, client, none, NOW)).toBeNull();
    // Purchase is sent by the API from the confirmed order, never relayed from the browser.
    expect(
      relayPayload(
        { ...base, name: "Purchase", eventId: "purchase-HC-1", url: SHOP },
        SHOP,
        client,
        none,
        NOW,
      ),
    ).toBeNull();
    expect(
      relayPayload({ ...base, eventId: "bad id", url: SHOP }, SHOP, client, none, NOW),
    ).toBeNull();
    expect(relayPayload("nope", SHOP, client, none, NOW)).toBeNull();
  });

  it("makes Meta's click id from fbclid when there is no _fbc cookie", () => {
    expect(clickId(null, new URL(`${SHOP}/?fbclid=IwAR1abc`), NOW)).toBe(`fb.1.${NOW}.IwAR1abc`);
    expect(clickId("fb.1.5.keep", new URL(`${SHOP}/?fbclid=x`), NOW)).toBe("fb.1.5.keep");
    expect(clickId(null, new URL(SHOP), NOW)).toBeNull();
  });

  it("the browser hands every Pixel event to /bff/signal with the same event id", async () => {
    const fbq = vi.fn();
    const beacons: { url: string; body: string }[] = [];
    vi.stubGlobal("fbq", fbq);
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    vi.stubGlobal("location", { pathname: "/product/a", search: "", href: `${SHOP}/product/a` });
    vi.stubGlobal("navigator", {
      sendBeacon: (url: string, blob: Blob) => {
        void blob.text().then((body) => beacons.push({ url, body }));
        return true;
      },
    });
    const id = trackMetaEvent("AddToCart", { value: 3000, currency: "INR" });
    await new Promise((r) => setTimeout(r, 0));
    expect(beacons).toHaveLength(1);
    expect(beacons[0].url).toBe("/bff/signal");
    expect(JSON.parse(beacons[0].body)).toMatchObject({
      name: "AddToCart",
      eventId: id,
      url: `${SHOP}/product/a`,
      custom: { value: 3000, currency: "INR" },
    });
    expect(fbq.mock.calls[0][3]).toEqual({ eventID: id });
  });

  it("sends nothing to the server on a private page", () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal("fbq", vi.fn());
    vi.stubGlobal("document", { cookie: "hc_consent=granted" });
    vi.stubGlobal("hcMetaDataset", "live");
    vi.stubGlobal("location", {
      pathname: "/concern/baldness",
      search: "",
      href: `${SHOP}/concern/baldness`,
    });
    vi.stubGlobal("navigator", { sendBeacon });
    expect(trackMetaEvent("PageView")).toBeNull();
    expect(sendBeacon).not.toHaveBeenCalled();
  });
});
