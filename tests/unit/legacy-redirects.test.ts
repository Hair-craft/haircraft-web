import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { legacyRedirects } from "@/lib/seo/legacy-redirects";

const shopPage = (p: string) =>
  existsSync(path.join(process.cwd(), "src/app/(shop)", p, "page.tsx"));

describe("guessed policy and sign-in addresses", () => {
  it("forwards the addresses found broken in the 16 Dec site check", () => {
    const to = Object.fromEntries(legacyRedirects.map((r) => [r.source, r.destination]));
    expect(to["/privacy-policy"]).toBe("/privacy");
    expect(to["/shipping-policy"]).toBe("/shipping");
    expect(to["/refund-policy"]).toBe("/returns");
    expect(to["/login"]).toBe("/sign-in");
  });

  it("is permanent, lands on real pages, never hides a page, and never chains", () => {
    const sources = new Set(legacyRedirects.map((r) => r.source));
    expect(sources.size).toBe(legacyRedirects.length);
    for (const r of legacyRedirects) {
      expect(r.permanent).toBe(true);
      expect(shopPage(r.destination), r.destination).toBe(true);
      expect(shopPage(r.source), r.source).toBe(false);
      expect(sources.has(r.destination), r.destination).toBe(false);
    }
  });
});
