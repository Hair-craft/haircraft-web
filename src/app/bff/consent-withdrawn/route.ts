import { NextResponse, type NextRequest } from "next/server";
import { settings } from "@/lib/env";
import { ACCESS_COOKIE } from "@/lib/session/cookies";

/**
 * POST /bff/consent-withdrawn: the visitor withdrew tracking consent (the consultant's
 * review, 2026-12-01: queued server events). The API then never sends the Purchases not
 * yet sent for their account's orders or for the orders this browser placed (the order
 * numbers it lists), nor their account's CompleteRegistration. Answers 204 either way.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!settings().metaPixelId || !secret) return new NextResponse(null, { status: 204 });
  let orderNumbers: string[] = [];
  try {
    const body = (await request.json()) as { orderNumbers?: unknown };
    if (Array.isArray(body.orderNumbers))
      orderNumbers = body.orderNumbers
        .filter((n): n is string => typeof n === "string" && /^HC-\d{4,10}$/i.test(n))
        .slice(0, 20);
  } catch {
    // No list: the account's orders only.
  }
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  try {
    await fetch(`${settings().apiBaseUrl}/meta/consent-withdrawn`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Storefront-Secret": secret,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ orderNumbers }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
  } catch {
    // Best effort; the browser has already stopped every tracker.
  }
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
