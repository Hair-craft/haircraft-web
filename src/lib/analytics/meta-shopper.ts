import "server-only";
import { cookies, headers } from "next/headers";
import { clientFrom, clientHeaders } from "@/lib/session/api";
import { CONSENT_COOKIE, TEST_COOKIE } from "./consent";
import { verifiedTestCode } from "./test-session";

const FBP = /^fb\.\d\.\d+\.\d+$/;
const FBC = /^fb\.\d\.\d+\.[A-Za-z0-9_-]+$/;

/**
 * The shopper, for the API when an order is placed or Magic Checkout opens (owner,
 * 2026-11-30): their IP and browser, and Meta's _fbp / _fbc cookies. The API keeps them
 * with the order so its Purchase (sent from the server once the order is confirmed)
 * matches the person, not the shop's server. Nothing else; never in the way of the order.
 * Opt-in (owner, 2026-11-30): without the visitor's consent, none of it is sent, and the API
 * keeps only that they did not consent (no Purchase is sent for the order).
 */
export async function shopperHeaders(): Promise<Record<string, string>> {
  try {
    const [incoming, jar] = await Promise.all([headers(), cookies()]);
    const client = clientFrom(incoming);
    if (jar.get(CONSENT_COOKIE)?.value !== "granted")
      return clientHeaders({ ...client, consent: false });
    const fbp = jar.get("_fbp")?.value;
    const fbc = jar.get("_fbc")?.value;
    // Only a signed test session started with the owner's key (2026-12-02).
    const test = verifiedTestCode(jar.get(TEST_COOKIE)?.value);
    const secret = process.env.REVALIDATE_SECRET;
    return {
      ...clientHeaders({ ...client, consent: true }),
      ...(fbp && FBP.test(fbp) ? { "X-Meta-Fbp": fbp } : {}),
      ...(fbc && FBC.test(fbc) ? { "X-Meta-Fbc": fbc } : {}),
      // The API honours the code only with the storefront's secret beside it.
      ...(test && secret ? { "X-Meta-Test": test, "X-Storefront-Secret": secret } : {}),
    };
  } catch {
    return {};
  }
}
