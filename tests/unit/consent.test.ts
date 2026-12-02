import { afterEach, describe, expect, it } from "vitest";
import { consentFrom, testCodeFrom } from "@/lib/analytics/consent";
import { cleanPageUrl, relayPayload } from "@/lib/analytics/meta-relay";
import {
  allowRelay,
  RELAY_LIMIT,
  RELAY_WINDOW_MS,
  resetRelayLimitForTests,
} from "@/lib/analytics/relay-limit";

const SHOP = "https://shop.haircraft.in";

describe("Tracking consent (owner, 2026-11-30: opt-in, every tracker)", () => {
  it("reads the visitor's choice from the cookies", () => {
    expect(consentFrom("a=1; hc_consent=granted; b=2")).toBe("granted");
    expect(consentFrom("hc_consent=denied")).toBe("denied");
    expect(consentFrom("hc_consent=maybe")).toBeNull();
    expect(consentFrom("other_hc_consent=granted")).toBeNull();
    expect(consentFrom(null)).toBeNull();
  });

  it("reads a controlled test session's code, only in Meta's TEST format", () => {
    expect(testCodeFrom("hc_meta_test=TEST82209.9999999999.abcdefghijklmnopqrstuvwxyz012")).toBe(
      "TEST82209",
    );
    // An unsigned code (typed by a visitor) is not a test session.
    expect(testCodeFrom("hc_meta_test=TEST82209")).toBeNull();
    expect(testCodeFrom("hc_meta_test=LIVE")).toBeNull();
    expect(testCodeFrom("")).toBeNull();
  });
});

describe("Relay: cleaned addresses, test sessions and the per-visitor limit (consultant review)", () => {
  afterEach(() => resetRelayLimitForTests());

  it("keeps only harmless query parameters in the page address", () => {
    expect(
      cleanPageUrl(
        new URL(`${SHOP}/shop?page=2&sort=price&meta_test=TEST1&fbclid=x&utm_campaign=sale#top`),
      ),
    ).toBe(`${SHOP}/shop?page=2&sort=price&utm_campaign=sale`);
    expect(cleanPageUrl(new URL(`${SHOP}/product/a?utm_campaign=hair-loss-offer`))).toBe(
      `${SHOP}/product/a`,
    );
  });

  it("marks a test session's events with its code", () => {
    const payload = relayPayload(
      { name: "PageView", eventId: "e-1", url: `${SHOP}/shop`, time: 1, custom: {} },
      SHOP,
      { ip: null, userAgent: null },
      { fbp: null, fbc: null },
      1000,
      "TEST82209",
    );
    expect(payload).toMatchObject({ consent: "granted", testEventCode: "TEST82209" });
  });

  it(`lets one visitor relay at most ${RELAY_LIMIT} events a minute`, () => {
    for (let i = 0; i < RELAY_LIMIT; i++) expect(allowRelay("49.36.1.2", 0)).toBe(true);
    expect(allowRelay("49.36.1.2", 1000)).toBe(false);
    expect(allowRelay("49.36.9.9", 1000)).toBe(true); // another visitor
    expect(allowRelay("49.36.1.2", RELAY_WINDOW_MS)).toBe(true); // next minute
  });
});
