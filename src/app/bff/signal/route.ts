import { NextResponse, type NextRequest } from "next/server";
import { relayPayload } from "@/lib/analytics/meta-relay";
import { settings } from "@/lib/env";
import { ACCESS_COOKIE } from "@/lib/session/cookies";
import { clientFrom } from "@/lib/session/api";

const NOTHING = () =>
  new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * POST /bff/signal: the browser hands each Meta event here too (navigator.sendBeacon), and
 * this server relays it to the API's /meta/events, which sends it to Meta's Conversions
 * API (owner, 2026-11-30). Always answers 204 at once; nothing for the browser to wait for.
 * Off unless the Meta Pixel is on and the API can be reached with the shared secret.
 */
export async function POST(request: NextRequest) {
  const { metaPixelId, siteUrl, apiBaseUrl } = settings();
  const secret = process.env.REVALIDATE_SECRET;
  if (!metaPixelId || !secret) return NOTHING();

  const text = await request.text().catch(() => "");
  if (!text || text.length > 16_000) return NOTHING();
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return NOTHING();
  }
  const payload = relayPayload(
    raw,
    new URL(siteUrl).origin,
    clientFrom(request.headers),
    {
      fbp: request.cookies.get("_fbp")?.value ?? null,
      fbc: request.cookies.get("_fbc")?.value ?? null,
    },
    Date.now(),
  );
  if (!payload) return NOTHING();

  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  try {
    await fetch(`${apiBaseUrl}/meta/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Storefront-Secret": secret,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
  } catch {
    // The browser's Pixel sent the same event; a missed server copy only lowers match quality.
  }
  return NOTHING();
}
