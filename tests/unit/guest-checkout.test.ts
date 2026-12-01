import { describe, expect, it } from "vitest";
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
  it("?meta_test=TEST… sets the cookie and leaves the address; ?meta_test=off ends it", async () => {
    const { proxy } = await import("@/proxy");
    const { NextRequest } = await import("next/server");
    const start = await proxy(
      new NextRequest("https://shop.haircraft.in/shop?meta_test=TEST82209&page=2"),
    );
    expect(start.status).toBe(307);
    expect(start.headers.get("location")).toBe("https://shop.haircraft.in/shop?page=2");
    expect(start.cookies.get("hc_meta_test")?.value).toBe("TEST82209");
    const end = await proxy(new NextRequest("https://shop.haircraft.in/shop?meta_test=off"));
    expect(end.cookies.get("hc_meta_test")?.value).toBe("");
  });
});
