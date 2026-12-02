import { NextResponse, type NextRequest } from "next/server";
import { CONSENT_COOKIE, TEST_COOKIE } from "@/lib/analytics/consent";
import { verifiedTestCode } from "@/lib/analytics/test-session";
import { relayPayload } from "@/lib/analytics/meta-relay";
import { allowRelay } from "@/lib/analytics/relay-limit";
import { settings } from "@/lib/env";
import { ACCESS_COOKIE } from "@/lib/session/cookies";
import { clientFrom } from "@/lib/session/api";

/** The most a browser may send in one event (bytes). */
const MAX_BODY = 16_000;

const NOTHING = () =>
  new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * POST /bff/signal: the browser hands each Meta event here too (navigator.sendBeacon), and
 * this server relays it to the API's /meta/events, which sends it to Meta's Conversions
 * API (owner, 2026-11-30). Always answers 204 at once; nothing for the browser to wait for.
 *
 * Relayed only when: the Meta Pixel is on and the API can be reached with the shared
 * secret (REVALIDATE_SECRET, sent server to server, never to the browser); the visitor
 * accepted tracking (hc_consent cookie); the body is at most 16 kB; the visitor has sent
 * fewer than 60 events this minute; and the event passes relayPayload's checks. The
 * visitor's IP is the last X-Forwarded-For entry, the one our own nginx added.
 */
export async function POST(request: NextRequest) {
  const { metaPixelId, siteUrl, apiBaseUrl } = settings();
  const secret = process.env.REVALIDATE_SECRET;
  if (!metaPixelId || !secret) return NOTHING();
  if (request.cookies.get(CONSENT_COOKIE)?.value !== "granted") return NOTHING();

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) return NOTHING();
  const client = clientFrom(request.headers);
  if (!allowRelay(client.ip, Date.now())) return NOTHING();

  const text = await request.text().catch(() => "");
  if (!text || text.length > MAX_BODY) return NOTHING();
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return NOTHING();
  }
  const test = request.cookies.get(TEST_COOKIE)?.value;
  const payload = relayPayload(
    raw,
    new URL(siteUrl).origin,
    client,
    {
      fbp: request.cookies.get("_fbp")?.value ?? null,
      fbc: request.cookies.get("_fbc")?.value ?? null,
    },
    Date.now(),
    verifiedTestCode(test),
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
