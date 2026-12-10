import { describe, expect, it } from "vitest";
import { isMalformedActionRequest } from "@/lib/bot-requests";

describe("made-up server-action ids (bots, 2026-12-10)", () => {
  it.each(["x", "0", '"x"', "r2s", "", "a".repeat(41), "a".repeat(43), "g".repeat(42), `${"a".repeat(41)} `])(
    "turns away %j",
    (id) => expect(isMalformedActionRequest(id)).toBe(true),
  );

  it("lets a real-shaped id through (an old tab after a deploy is Next.js's to answer)", () => {
    expect(isMalformedActionRequest("40c3a1f0e9b2d4c6a8e0f1b3d5c7e9a1b3c5d7e9f1")).toBe(false);
    expect(isMalformedActionRequest("40C3A1F0E9B2D4C6A8E0F1B3D5C7E9A1B3C5D7E9F1")).toBe(false);
  });

  it("leaves ordinary requests alone", () => {
    expect(isMalformedActionRequest(null)).toBe(false);
  });
});
