import { describe, expect, it } from "vitest";
import {
  DELIVERED_STATUSES,
  ORDER_FILTERS,
  progressSteps,
  statusLabel,
  statusMessage,
  statusTone,
} from "@/lib/orders/rules";

/** Exchange and doorstep-return steps (owner, 2026-12-17). */
type Entry = { status: string; at: string; note: string | null };
const shipped: Entry[] = [
  { status: "PENDING_PAYMENT", at: "2026-12-01T04:00:00Z", note: null },
  { status: "CONFIRMED", at: "2026-12-01T04:05:00Z", note: null },
  { status: "PROCESSING", at: "2026-12-01T09:00:00Z", note: null },
  { status: "SHIPPED", at: "2026-12-02T04:00:00Z", note: null },
];
const delivered: Entry[] = [
  ...shipped,
  { status: "DELIVERED", at: "2026-12-04T04:00:00Z", note: null },
];
const line = (status: string, timeline: Entry[]) =>
  progressSteps({ status, placedAt: "2026-12-01T04:00:00Z", timeline }).map((s) => [
    s.label,
    s.done,
  ]);

describe("exchange and returned orders", () => {
  it("adds the exchange steps after Delivered", () => {
    const requested = [
      ...delivered,
      { status: "EXCHANGE_REQUESTED", at: "2026-12-05T04:00:00Z", note: null },
    ];
    expect(line("EXCHANGE_REQUESTED", requested)).toEqual([
      ["Placed", true],
      ["Confirmed", true],
      ["Packed", true],
      ["Shipped", true],
      ["Delivered", true],
      ["Exchange requested", true],
      ["Exchanged", false],
    ]);
    const done = [...requested, { status: "EXCHANGED", at: "2026-12-09T04:00:00Z", note: null }];
    const steps = progressSteps({
      status: "EXCHANGED",
      placedAt: "2026-12-01T04:00:00Z",
      timeline: done,
    });
    expect(steps.every((s) => s.done)).toBe(true);
    expect(steps.at(-1)).toMatchObject({ label: "Exchanged", at: "2026-12-09T04:00:00Z" });
  });

  it("drops the exchange steps when the exchange was closed", () => {
    const closed = [
      ...delivered,
      { status: "EXCHANGE_REQUESTED", at: "2026-12-05T04:00:00Z", note: null },
      { status: "DELIVERED", at: "2026-12-06T04:00:00Z", note: "Not going ahead" },
    ];
    expect(line("DELIVERED", closed).map(([label]) => label)).toEqual([
      "Placed",
      "Confirmed",
      "Packed",
      "Shipped",
      "Delivered",
    ]);
  });

  it("shows Returned to us in place of Delivered, and the normal line once sent again", () => {
    const returned = [
      ...shipped,
      { status: "RETURNED", at: "2026-12-06T04:00:00Z", note: "Customer refused" },
    ];
    expect(line("RETURNED", returned)).toEqual([
      ["Placed", true],
      ["Confirmed", true],
      ["Packed", true],
      ["Shipped", true],
      ["Returned to us", true],
    ]);
    const again = [...returned, { status: "SHIPPED", at: "2026-12-07T04:00:00Z", note: null }];
    expect(line("SHIPPED", again)).toEqual([
      ["Placed", true],
      ["Confirmed", true],
      ["Packed", true],
      ["Shipped", true],
      ["Delivered", false],
    ]);
  });

  it("names, colours and explains the new statuses", () => {
    expect(statusLabel("EXCHANGE_REQUESTED")).toBe("Exchange requested");
    expect(statusLabel("EXCHANGED")).toBe("Exchanged");
    expect(statusLabel("RETURNED")).toBe("Returned to us");
    expect(statusTone("EXCHANGE_REQUESTED")).toBe("gold");
    expect(statusTone("EXCHANGED")).toBe("mint");
    expect(statusTone("RETURNED")).toBe("gold");
    expect(statusMessage("EXCHANGE_REQUESTED")).toContain("pickup");
    expect(statusMessage("RETURNED")).toContain("brought this parcel back");
    expect(statusMessage("SHIPPED")).toBeNull();
    expect(ORDER_FILTERS.map((f) => f.label)).toContain("Exchange requested");
  });

  it("still counts an exchanged order as delivered (reviews)", () => {
    expect(DELIVERED_STATUSES).toEqual(["DELIVERED", "EXCHANGE_REQUESTED", "EXCHANGED"]);
  });
});
