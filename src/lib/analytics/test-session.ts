import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { TEST_CODE } from "./consent";

/**
 * Who may start a Meta test session (the consultant, 2026-12-02: "restrict test-session
 * activation to authorized testing to prevent public visitors from manipulating
 * production tracking").
 *
 * - Starting one needs the owner's link: `?meta_test=TEST18693&meta_test_key=<key>`, where
 *   the code is one of META_TEST_EVENT_CODES and the key is META_TEST_ACCESS_KEY (at
 *   least 24 characters; unset: test sessions can't be started at all).
 * - The browser then gets a signed cookie, `TEST18693.<expiry>.<signature>`, good for
 *   4 hours. The shop's server honours it only while the signature and expiry hold and the
 *   code is still allowed, so a made-up cookie or a code typed into the address does
 *   nothing: that visitor stays ordinary traffic.
 */
export const TEST_SESSION_SECONDS = 4 * 60 * 60;
export const TEST_KEY_PARAM = "meta_test_key";

type Env = Record<string, string | undefined>;

export interface TestSessionSettings {
  key: string | null;
  codes: Set<string>;
}

export function testSessionSettings(env: Env = process.env): TestSessionSettings {
  const key = env.META_TEST_ACCESS_KEY?.trim() ?? "";
  return {
    key: key.length >= 24 ? key : null,
    codes: new Set(
      (env.META_TEST_EVENT_CODES ?? "")
        .split(",")
        .map((code) => code.trim())
        .filter((code) => TEST_CODE.test(code)),
    ),
  };
}

const sign = (payload: string, key: string) =>
  createHmac("sha256", key).update(payload).digest("base64url");

const sameText = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/**
 * The cookie for an authorized start, or null: the code must be allowed and the key must
 * be the owner's.
 */
export function startTestSession(
  code: string,
  givenKey: string | null,
  settings: TestSessionSettings,
  nowMs: number,
): string | null {
  if (!settings.key || !givenKey || !settings.codes.has(code)) return null;
  if (!sameText(givenKey, settings.key)) return null;
  const expiry = Math.floor(nowMs / 1000) + TEST_SESSION_SECONDS;
  const payload = `${code}.${expiry}`;
  return `${payload}.${sign(payload, settings.key)}`;
}

/** The test code a cookie proves (signed, unexpired, still allowed), or null. */
export function verifiedTestCode(
  cookie: string | null | undefined,
  settings: TestSessionSettings = testSessionSettings(),
  nowMs: number = Date.now(),
): string | null {
  if (!cookie || !settings.key) return null;
  const match = /^(TEST\d{1,12})\.(\d{1,12})\.([A-Za-z0-9_-]{20,100})$/.exec(cookie);
  if (!match) return null;
  const [, code, expiry, signature] = match;
  if (!settings.codes.has(code)) return null;
  if (Number(expiry) * 1000 < nowMs) return null;
  return sameText(signature, sign(`${code}.${expiry}`, settings.key)) ? code : null;
}

/** The verified test code in a Cookie header, or null. */
export function verifiedTestCodeFromHeader(cookieHeader: string | null | undefined): string | null {
  const match = /(?:^|;\s*)hc_meta_test=([^;]+)/.exec(cookieHeader ?? "");
  return match ? verifiedTestCode(decodeURIComponent(match[1])) : null;
}
