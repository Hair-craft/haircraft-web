/**
 * My orders: rules that need no server or browser, so they are unit-tested
 * (status words, filters, the progress line, refunds, cancel reasons).
 */
import { formatPrice } from "@/lib/format";

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  // Exchange and doorstep return (owner, 2026-12-17).
  "EXCHANGE_REQUESTED",
  "EXCHANGED",
  "RETURNED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Delivered, as far as the customer is concerned (an exchange doesn't undo delivery). */
export const DELIVERED_STATUSES: readonly string[] = [
  "DELIVERED",
  "EXCHANGE_REQUESTED",
  "EXCHANGED",
];

/** The customer's words for each status. */
export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  CONFIRMED: "Confirmed",
  PROCESSING: "Being packed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  EXCHANGE_REQUESTED: "Exchange requested",
  EXCHANGED: "Exchanged",
  RETURNED: "Returned to us",
  CANCELLED: "Cancelled",
};

export type BadgeTone = "gold" | "deep" | "mint" | "muted";

export function statusTone(status: string): BadgeTone {
  if (status === "PENDING_PAYMENT" || status === "EXCHANGE_REQUESTED" || status === "RETURNED")
    return "gold";
  if (status === "DELIVERED" || status === "EXCHANGED") return "mint";
  if (status === "CANCELLED") return "muted";
  return "deep";
}

export const statusLabel = (status: string) =>
  (STATUS_LABELS as Record<string, string>)[status] ?? status;

/** The filter chips on the list (the API filters by one status at a time). */
export const ORDER_FILTERS: { value: OrderStatus | null; label: string }[] = [
  { value: null, label: "All" },
  ...ORDER_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })),
];

/** The list's address-bar state: `?status=shipped&page=2` (anything else is ignored). */
export function readOrdersQuery(params: Record<string, string | string[] | undefined>): {
  status: OrderStatus | null;
  page: number;
} {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const status = one(params.status)?.toUpperCase();
  const page = Number(one(params.page));
  return {
    status: (ORDER_STATUSES as readonly string[]).includes(status ?? "")
      ? (status as OrderStatus)
      : null,
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
}

export function ordersHref(query: { status: OrderStatus | null; page: number }): string {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status.toLowerCase());
  if (query.page > 1) params.set("page", String(query.page));
  const text = params.toString();
  return text ? `/account/orders?${text}` : "/account/orders";
}

/** A line on the payment, shown when it matters (unpaid, refunds, a failed payment). */
export function paymentNote(order: {
  status: string;
  paymentStatus: string;
  paymentMethod: string;
}): string | null {
  switch (order.paymentStatus) {
    case "REFUND_PENDING":
      return "Refund pending";
    case "REFUNDED":
      return "Refunded";
    case "PARTIALLY_REFUNDED":
      return "Partly refunded";
  }
  if (order.paymentMethod === "COD" && order.status !== "CANCELLED")
    return order.paymentStatus === "PAID" ? "Paid on delivery" : "Pay on delivery";
  return null;
}

/** What a refund means for the customer, in plain words. */
export function refundText(paymentStatus: string, amount: string): string | null {
  switch (paymentStatus) {
    case "REFUND_PENDING":
      return `Your refund of ${formatPrice(amount)} has started. It usually reaches your account in 5–7 working days, on the method you paid with.`;
    case "REFUNDED":
      return `${formatPrice(amount)} has been refunded to the method you paid with.`;
    case "PARTIALLY_REFUNDED":
      return "Part of your payment has been refunded to the method you paid with.";
  }
  return null;
}

export interface TimelineEntry {
  status: string;
  at: string;
  note: string | null;
}

export interface ProgressStep {
  label: string;
  /** When it happened (ISO), or null if not yet. */
  at: string | null;
  done: boolean;
}

/**
 * The progress line: Placed → Confirmed → Packed → Shipped → Delivered,
 * each with its date once reached. Cancelled orders show no progress line.
 * An exchange adds Exchange requested → Exchanged after Delivered; a parcel
 * the courier brought back shows Returned to us in place of Delivered
 * (owner, 2026-12-17).
 */
export function progressSteps(order: {
  status: string;
  placedAt: string;
  timeline: TimelineEntry[];
}): ProgressStep[] {
  // The latest time each status was reached: an order put back (e.g. delivered,
  // then back to shipped) shows when it last got there.
  const reached = (status: string) =>
    order.timeline.findLast((t) => t.status === status)?.at ?? null;
  const exchange = order.status === "EXCHANGE_REQUESTED" || order.status === "EXCHANGED";
  const returned = order.status === "RETURNED";
  const order_ = [
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    returned ? "RETURNED" : "DELIVERED",
    ...(exchange ? ["EXCHANGE_REQUESTED", "EXCHANGED"] : []),
  ];
  const current = order_.indexOf(order.status);
  const step = (label: string, status: string, index: number): ProgressStep => {
    // Nothing past the order's status is done, even if its history once got there
    // (owner, 2026-11-13: an order back to shipped must not still show Delivered).
    if (current >= 0 && index > current) return { label, at: null, done: false };
    const at = reached(status);
    return { label, at, done: at !== null || current >= 0 };
  };
  return [
    { label: "Placed", at: order.placedAt, done: true },
    step("Confirmed", "CONFIRMED", 0),
    step("Packed", "PROCESSING", 1),
    step("Shipped", "SHIPPED", 2),
    returned ? step("Returned to us", "RETURNED", 3) : step("Delivered", "DELIVERED", 3),
    ...(exchange
      ? [step("Exchange requested", "EXCHANGE_REQUESTED", 4), step("Exchanged", "EXCHANGED", 5)]
      : []),
  ];
}

/** A line under the progress line for the steps that need explaining. */
export function statusMessage(status: string): string | null {
  switch (status) {
    case "EXCHANGE_REQUESTED":
      return "We've registered your exchange. We'll arrange the pickup and send your replacement; please keep the item unused and in its original packaging.";
    case "EXCHANGED":
      return "Your replacement has been delivered. We hope you love it.";
    case "RETURNED":
      return "The courier brought this parcel back to us. We'll be in touch to send it again or to cancel the order.";
  }
  return null;
}

/** The reasons offered when cancelling. */
export const CANCEL_REASONS = [
  "Ordered by mistake",
  "Want a different length or colour",
  "Found a better price",
  "Delivery takes too long",
  "Other",
] as const;

/** The reason sent to the API (3–500 characters), or the problem to show. */
export function cancelReason(
  choice: string,
  details: string,
): { reason: string } | { problem: string } {
  const extra = details.trim().replace(/\s+/g, " ");
  if (!(CANCEL_REASONS as readonly string[]).includes(choice))
    return { problem: "Please choose a reason." };
  if (choice === "Other") {
    if (extra.length < 3)
      return { problem: "Please tell us a little more (at least 3 characters)." };
    return { reason: `Other: ${extra}`.slice(0, 500) };
  }
  return { reason: (extra ? `${choice}: ${extra}` : choice).slice(0, 500) };
}

/** "7 Oct 2026". */
export function orderDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/** "7 Oct, 3:45 pm". */
export function orderDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}
