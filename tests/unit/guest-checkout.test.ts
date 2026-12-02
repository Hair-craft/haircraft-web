import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { needsSession } from "@/proxy";

const q = (search = "") => new URLSearchParams(search);

describe("shopping without an account (owner, 2026-11-20)", () => {
  it("lets a guest reach checkout and their order's private confirmation link", () => {
    expect(needsSession("/checkout", q())).toBe(false);
    expect(needsSession("/checkout/placed/HC-100042", q(`t=${"a1".repeat(24)}`))).toBe(false);
  });

  it("still asks to sign in for accounts, the wishlist and confirmation pages without the link", () => {
    expect(needsSession("/account/orders", q())).toBe(true);
    expect(needsSession("/wishlist", q())).toBe(true);
    expect(needsSession("/checkout/placed/HC-100042", q())).toBe(true);
    expect(needsSession("/checkout/placed/HC-100042", q("t=short"))).toBe(true);
    expect(needsSession("/checkout/address", q())).toBe(true);
  });
});

describe("Controlled test sessions start on the server (consultant review, round 4)", () => {
  // Authorized testing only (2026-12-02): the owner's key and an allowed code.
  const KEY = "owner-test-key-0123456789abcdef";
  beforeAll(() => {
    process.env.META_TEST_ACCESS_KEY = KEY;
    process.env.META_TEST_EVENT_CODES = "TEST82209";
  });
  afterAll(() => {
    delete process.env.META_TEST_ACCESS_KEY;
    delete process.env.META_TEST_EVENT_CODES;
  });

  it("the owner's link starts a signed session and leaves the address; ?meta_test=off ends it", async () => {
    const { proxy } = await import("@/proxy");
    const { NextRequest } = await import("next/server");
    const start = await proxy(
      new NextRequest(
        `https://shop.haircraft.in/shop?meta_test=TEST82209&meta_test_key=${KEY}&page=2`,
      ),
    );
    expect(start.status).toBe(307);
    expect(start.headers.get("location")).toBe("https://shop.haircraft.in/shop?page=2");
    expect(start.cookies.get("hc_meta_test")?.value).toMatch(/^TEST82209\.\d+\.[\w-]{20,}$/);
    const end = await proxy(new NextRequest("https://shop.haircraft.in/shop?meta_test=off"));
    expect(end.cookies.get("hc_meta_test")?.value).toBe("");
  });

  it("a public visitor can't start one: no key, a wrong key or an unlisted code", async () => {
    const { proxy } = await import("@/proxy");
    const { NextRequest } = await import("next/server");
    for (const search of [
      "meta_test=TEST82209",
      "meta_test=TEST82209&meta_test_key=guess",
      `meta_test=TEST11111&meta_test_key=${KEY}`,
    ]) {
      const res = await proxy(new NextRequest(`https://shop.haircraft.in/shop?${search}`));
      expect(res.headers.get("location")).toBe("https://shop.haircraft.in/shop");
      expect(res.cookies.get("hc_meta_test")?.value).toBe("");
    }
  });
});
