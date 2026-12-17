import { NextResponse, type NextRequest } from "next/server";
import { settings } from "@/lib/env";
import { gateDecision } from "@/lib/gate";
import { isMalformedActionRequest, NEXT_ACTION_HEADER } from "@/lib/bot-requests";
import { clientFrom } from "@/lib/session/api";
import {
  ACCESS_COOKIE,
  clearedSessionCookies,
  REFRESH_COOKIE,
  sessionCookies,
  type CookieToSet,
} from "@/lib/session/cookies";
import { refreshSession } from "@/lib/session/refresh";
import { DEFAULT_AFTER_SIGN_IN, safeNext } from "@/lib/session/rules";
import { TEST_CODE, TEST_COOKIE } from "@/lib/analytics/consent";
import {
  startTestSession,
  TEST_KEY_PARAM,
  TEST_SESSION_SECONDS,
  testSessionSettings,
} from "@/lib/analytics/test-session";
import { PAGE_HEADER } from "@/lib/analytics/page-header";
import {
  RECEIPT_COOKIE_MAX_AGE,
  RECEIPT_TOKEN,
  receiptCookieName,
  receiptOrder,
} from "@/lib/checkout/receipt";

/**
 * Shopping needs no account (owner, 2026-11-20): with Razorpay Magic Checkout
 * a guest buys in Razorpay's window and sees their order by its private link
 * (`/checkout/placed/HC-…?t=…`). `/checkout` itself decides: the bag with
 * Magic Checkout on, sign-in for the shop's own checkout.
 */
export const needsSession = (
  path: string,
  search: URLSearchParams,
  cookie: (name: string) => string | undefined = () => undefined,
) =>
  path === "/account" ||
  path.startsWith("/account/") ||
  path === "/wishlist" ||
  (path.startsWith("/checkout/") && !isGuestReceipt(path, search, cookie));
/** A guest's order page: its private code in the link, or already in its cookie. */
const isGuestReceipt = (
  path: string,
  search: URLSearchParams,
  cookie: (name: string) => string | undefined,
) => {
  const order = receiptOrder(path);
  if (!order) return false;
  return (
    RECEIPT_TOKEN.test(search.get("t") ?? "") ||
    RECEIPT_TOKEN.test(cookie(receiptCookieName(order)) ?? "")
  );
};
const isSignInPage = (path: string) => path === "/sign-in" || path === "/register";

/**
 * Runs before every page request (not for static files and images, see
 * `matcher`):
 *
 * 0. made-up server-action ids from bots get a 400 (`lib/bot-requests.ts`)
 * 1. the coming-soon gate
 * 2. the session: when the access-token cookie has run out but the refresh
 *    token is there, refresh once (shared by requests arriving together),
 *    and hand the new cookies both to this request's page and to the browser
 * 3. account pages need a session; the sign-in pages don't make sense with one
 */
export async function proxy(request: NextRequest) {
  // Bots' made-up server-action ids: a plain 400, not a 500 and an error log line.
  if (isMalformedActionRequest(request.headers.get(NEXT_ACTION_HEADER))) {
    return new NextResponse(null, { status: 400 });
  }
  const { storeOpen, homeComingSoon } = settings();
  const decision = gateDecision(request.nextUrl.pathname, storeOpen, homeComingSoon);
  if (decision.action === "rewrite") {
    return NextResponse.rewrite(new URL(decision.to, request.url));
  }
  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.url), decision.temporary ? 307 : 308);
  }

  const production = process.env.NODE_ENV === "production";

  // A controlled Meta test session (the consultant's review, round 4): ?meta_test=TEST12345
  // starts it, ?meta_test=off ends it, on the server, before any tracker could load; the
  // code then leaves the address.
  // Authorized testing only (2026-12-02): starting needs the owner's key as well
  // (?meta_test=TEST18693&meta_test_key=…); the cookie is signed and lasts 4 hours. Without
  // a valid key the address is cleaned and the visitor stays ordinary traffic.
  const metaTest = request.nextUrl.searchParams.get("meta_test");
  if (metaTest !== null) {
    const plain = request.nextUrl.clone();
    const givenKey = plain.searchParams.get(TEST_KEY_PARAM);
    plain.searchParams.delete("meta_test");
    plain.searchParams.delete(TEST_KEY_PARAM);
    const moved = NextResponse.redirect(plain);
    const cookie = TEST_CODE.test(metaTest)
      ? startTestSession(metaTest, givenKey, testSessionSettings(), Date.now())
      : null;
    if (cookie)
      moved.cookies.set(TEST_COOKIE, cookie, {
        secure: production,
        sameSite: "lax",
        path: "/",
        maxAge: TEST_SESSION_SECONDS,
      });
    else moved.cookies.set(TEST_COOKIE, "", { path: "/", maxAge: 0 });
    return moved;
  }

  // A guest's private order link: the code goes into a server-only cookie for that order
  // and the page is shown at its plain address, so no analytics ever sees the code.
  const receipt = receiptOrder(request.nextUrl.pathname);
  const code = request.nextUrl.searchParams.get("t");
  if (receipt && code && RECEIPT_TOKEN.test(code)) {
    const plain = request.nextUrl.clone();
    plain.searchParams.delete("t");
    const moved = NextResponse.redirect(plain);
    moved.cookies.set(receiptCookieName(receipt), code, {
      httpOnly: true,
      secure: production,
      sameSite: "lax",
      path: "/",
      maxAge: RECEIPT_COOKIE_MAX_AGE,
    });
    return moved;
  }

  const toBrowser: CookieToSet[] = [];
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!request.cookies.get(ACCESS_COOKIE)?.value && refreshToken) {
    const outcome = await refreshSession(refreshToken, clientFrom(request.headers));
    if (outcome.kind === "ok") {
      const fresh = sessionCookies(outcome.tokens, production, Date.now());
      for (const cookie of fresh) request.cookies.set(cookie.name, cookie.value);
      toBrowser.push(...fresh);
    } else if (outcome.kind === "ended") {
      const cleared = clearedSessionCookies(production);
      for (const cookie of cleared) request.cookies.delete(cookie.name);
      toBrowser.push(...cleared);
    }
    // "keep" and "unavailable": this request continues as a guest; cookies are left alone.
  }

  const path = request.nextUrl.pathname;
  const signedIn = Boolean(request.cookies.get(ACCESS_COOKIE)?.value);
  let response: NextResponse;
  if (
    needsSession(path, request.nextUrl.searchParams, (name) => request.cookies.get(name)?.value) &&
    !signedIn
  ) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("next", `${path}${request.nextUrl.search}`);
    response = NextResponse.redirect(signIn);
  } else if (isSignInPage(path) && signedIn) {
    const next = safeNext(request.nextUrl.searchParams.get("next")) ?? DEFAULT_AFTER_SIGN_IN;
    response = NextResponse.redirect(new URL(next, request.url));
  } else {
    // The page sees the refreshed (or removed) cookies through the request headers.
    // The layout loads trackers only on approved pages: it needs this page's address.
    request.headers.set(PAGE_HEADER, `${path}${request.nextUrl.search}`);
    response = NextResponse.next({ request: { headers: request.headers } });
  }
  for (const cookie of toBrowser) response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}

export const config = {
  // Everything except Next.js internals, files from /public (images, logo…) and the
  // request form's uploads (proxy would buffer their body and cut it at 10 MB).
  matcher: [
    "/((?!_next/static|_next/image|images/|api/requests/upload|.*\\.(?:png|jpg|jpeg|gif|svg|webp|avif|ico|txt|xml)$).*)",
  ],
};
