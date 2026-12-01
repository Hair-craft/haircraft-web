import { NextResponse, type NextRequest } from "next/server";
import { RECEIPT_TOKEN } from "@/lib/checkout/receipt";
import { settings } from "@/lib/env";
import { ACCESS_COOKIE } from "@/lib/session/cookies";

/**
 * POST /bff/consent-withdrawn: the visitor withdrew tracking consent (the consultant's
 * review: queued server events). The API then never sends the Purchases not yet sent for:
 * - the signed-in customer's own orders (their access token proves the account), and
 * - a guest's orders whose private code this browser holds (its hc_receipt_<order>
 *   cookies, set when the guest opened their order link; HttpOnly, read here only).
 * Nothing the browser itself says is trusted (round 4: ownership of every order verified);
 * the API checks each code against the order. Answers 204 either way.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!settings().metaPixelId || !secret) return new NextResponse(null, { status: 204 });
  const receipts = request.cookies
    .getAll()
    .map((cookie) => ({
      match: /^hc_receipt_(HC-\d{4,10})$/i.exec(cookie.name),
      token: cookie.value,
    }))
    .filter(
      (c): c is { match: RegExpExecArray; token: string } =>
        !!c.match && RECEIPT_TOKEN.test(c.token),
    )
    .slice(0, 20)
    .map((c) => ({ orderNumber: c.match[1].toUpperCase(), token: c.token }));
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  try {
    await fetch(`${settings().apiBaseUrl}/meta/consent-withdrawn`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Storefront-Secret": secret,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ receipts }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
  } catch {
    // Best effort; the browser has already stopped every tracker.
  }
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
