import { describe, expect, it } from "vitest";
import { announcementItems } from "@/components/layout/announcement-bar";
import { authorised, requestedTags } from "@/lib/revalidate";

const secret = "s".repeat(40);

describe("cache refresh from the API", () => {
  it("needs the shared secret as a bearer token", () => {
    expect(authorised(`Bearer ${secret}`, secret)).toBe(true);
    expect(authorised(`Bearer ${secret}x`, secret)).toBe(false);
    expect(authorised(secret, secret)).toBe(false);
    expect(authorised(null, secret)).toBe(false);
  });

  it("is off without a long enough secret", () => {
    expect(authorised("Bearer ", "")).toBe(false);
    expect(authorised("Bearer short", "short")).toBe(false);
    expect(authorised(`Bearer ${secret}`, undefined)).toBe(false);
  });

  it("refreshes the known tags asked for, or all of them", () => {
    expect(requestedTags({ tags: ["products"] })).toEqual(["products"]);
    expect(requestedTags({ tags: ["products", "categories", "users"] })).toEqual([
      "products",
      "categories",
    ]);
    expect(requestedTags({ tags: ["reviews"] })).toEqual(["reviews"]);
    expect(requestedTags({ tags: ["users"] })).toEqual([
      "products",
      "categories",
      "reviews",
      "home",
      "seo",
    ]);
    expect(requestedTags(null)).toEqual(["products", "categories", "reviews", "home", "seo"]);
    expect(requestedTags({ tags: ["seo"] })).toEqual(["seo"]);
  });
});

describe("free delivery", () => {
  it("is announced from ₹599", () => {
    expect(announcementItems("599")[0]).toBe("Free shipping above ₹599");
  });
});

describe("every cached API call can be refreshed by the API (2026-12-28)", () => {
  it("uses only tags the refresh endpoint accepts", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const { REVALIDATE_TAGS } = await import("@/lib/revalidate");
    const dir = "src/lib/api";
    const used = new Set<string>();
    for (const name of readdirSync(dir).filter((n) => n.endsWith(".ts"))) {
      const text = readFileSync(join(dir, name), "utf8");
      for (const m of text.matchAll(/tags:\s*\[([^\]]*)\]/g))
        for (const t of m[1].matchAll(/"([^"]+)"/g)) used.add(t[1]);
    }
    // Shop policies (delivery charge, COD…) come from the API's settings, not the admin,
    // and refresh on their own timer; noted in the SEO Manager report (2026-12-28).
    used.delete("shop-policies");
    expect(used.size).toBeGreaterThan(0);
    expect(used.has("seo")).toBe(true);
    expect(
      [...used].filter((tag) => !(REVALIDATE_TAGS as readonly string[]).includes(tag)),
    ).toEqual([]);
  });
});
