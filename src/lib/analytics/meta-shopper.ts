import "server-only";
import { cookies, headers } from "next/headers";
import { clientFrom, clientHeaders } from "@/lib/session/api";

const FBP = /^fb\.\d\.\d+\.\d+$/;
const FBC = /^fb\.\d\.\d+\.[A-Za-z0-9_-]+$/;

/**
 * The shopper, for the API when an order is placed or Magic Checkout opens (owner,
 * 2026-11-30): their IP and browser, and Meta's _fbp / _fbc cookies. The API keeps them
 * with the order so its Purchase (sent from the server once the order is confirmed)
 * matches the person, not the shop's server. Nothing else; never in the way of the order.
 */
export async function shopperHeaders(): Promise<Record<string, string>> {
  try {
    const [incoming, jar] = await Promise.all([headers(), cookies()]);
    const fbp = jar.get("_fbp")?.value;
    const fbc = jar.get("_fbc")?.value;
    return {
      ...clientHeaders(clientFrom(incoming)),
      ...(fbp && FBP.test(fbp) ? { "X-Meta-Fbp": fbp } : {}),
      ...(fbc && FBC.test(fbc) ? { "X-Meta-Fbc": fbc } : {}),
    };
  } catch {
    return {};
  }
}
