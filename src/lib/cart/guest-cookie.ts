import "server-only";
import { clampQuantity, MAX_CART_LINES, mergeGuestLines, type GuestLine } from "./rules";

/**
 * The guest bag cookie's format (moved from `rules.ts`, 2026-12-10): it uses Node's Buffer,
 * so it stays on the server and out of the pages' JavaScript.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The guest cookie's value: compact JSON (`[["<variantId>",2],…]`), base64url so it is cookie-safe. */
export function encodeGuestCart(lines: GuestLine[]): string {
  const data = lines.slice(0, MAX_CART_LINES).map((l) => [l.variantId, l.quantity]);
  return Buffer.from(JSON.stringify(data)).toString("base64url");
}

/** Reads the guest cookie, ignoring anything malformed (a bad cookie is just an empty bag). */
export function decodeGuestCart(value: string | undefined): GuestLine[] {
  if (!value) return [];
  try {
    const data: unknown = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (!Array.isArray(data)) return [];
    const lines: GuestLine[] = [];
    for (const entry of data) {
      if (!Array.isArray(entry) || typeof entry[0] !== "string" || !UUID.test(entry[0])) continue;
      if (typeof entry[1] !== "number" || !Number.isFinite(entry[1])) continue;
      lines.push({ variantId: entry[0].toLowerCase(), quantity: clampQuantity(entry[1]) });
    }
    return mergeGuestLines(lines);
  } catch {
    return [];
  }
}
