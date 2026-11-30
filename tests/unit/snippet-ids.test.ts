import { describe, expect, it } from "vitest";
import { SNIPPET_IDS, TRACKER_GLOBALS } from "@/lib/analytics/snippet-ids";

describe("Analytics <script> ids (owner, 2026-11-30: no tracking)", () => {
  it('never take a tracker\'s own global name (id="clarity" broke Clarity)', () => {
    const ids = Object.values(SNIPPET_IDS);
    for (const id of ids) expect(TRACKER_GLOBALS).not.toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
