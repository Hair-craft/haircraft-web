"use client";

import { useEffect } from "react";
import {
  trackInitiateCheckout,
  trackPurchase,
  type MetaItem,
} from "@/lib/analytics/meta-shop-events";

/** Meta InitiateCheckout on the checkout page, with the bag and its total (owner, 2026-11-30). */
export function MetaInitiateCheckout({ items, value }: { items: MetaItem[]; value: string }) {
  const signature = JSON.stringify([items, value]);
  useEffect(() => {
    const [list, total] = JSON.parse(signature) as [MetaItem[], string];
    trackInitiateCheckout(list, total);
  }, [signature]);
  return null;
}

/**
 * Meta Purchase on the order page, once the order is confirmed: paid online, or cash on
 * delivery (owner, 2026-11-30). A pay-online order that is still unpaid sends it after
 * the payment, when the page is refreshed with the order paid. Once per order.
 */
export function MetaPurchase({
  orderNumber,
  items,
  value,
  confirmed,
  testOrder = false,
}: {
  orderNumber: string;
  /** Placed in a controlled Meta test session: never a production Purchase. */
  testOrder?: boolean;
  items: MetaItem[];
  value: string;
  confirmed: boolean;
}) {
  const signature = JSON.stringify([orderNumber, items, value]);
  useEffect(() => {
    if (!confirmed) return;
    const [number, list, total] = JSON.parse(signature) as [string, MetaItem[], string];
    trackPurchase(number, list, total, { testOrder });
  }, [confirmed, signature, testOrder]);
  return null;
}
