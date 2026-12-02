import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { startTestSession, testSessionSettings, verifiedTestCode, TEST_SESSION_SECONDS } =
  await import("@/lib/analytics/test-session");

const settings = testSessionSettings({
  META_TEST_ACCESS_KEY: "owner-test-key-0123456789abcdef",
  META_TEST_EVENT_CODES: "TEST18693",
});
const NOW = Date.UTC(2026, 11, 2, 12, 0, 0);

describe("test sessions: authorized testing only (2026-12-02)", () => {
  it("starts only with the owner's key and an allowed code", () => {
    expect(startTestSession("TEST18693", settings.key, settings, NOW)).toMatch(
      /^TEST18693\.\d+\.[\w-]+$/,
    );
    expect(startTestSession("TEST18693", null, settings, NOW)).toBeNull();
    expect(startTestSession("TEST18693", "wrong-key-0123456789abcdef", settings, NOW)).toBeNull();
    expect(startTestSession("TEST12345", settings.key, settings, NOW)).toBeNull();
  });

  it("can't be started at all without a key of at least 24 characters", () => {
    const none = testSessionSettings({ META_TEST_EVENT_CODES: "TEST18693" });
    const short = testSessionSettings({
      META_TEST_ACCESS_KEY: "short",
      META_TEST_EVENT_CODES: "TEST18693",
    });
    expect(none.key).toBeNull();
    expect(short.key).toBeNull();
    expect(startTestSession("TEST18693", "anything", none, NOW)).toBeNull();
  });

  it("honours the signed cookie for 4 hours only, and never a tampered one", () => {
    const cookie = startTestSession("TEST18693", settings.key, settings, NOW)!;
    expect(verifiedTestCode(cookie, settings, NOW)).toBe("TEST18693");
    expect(verifiedTestCode(cookie, settings, NOW + (TEST_SESSION_SECONDS - 60) * 1000)).toBe(
      "TEST18693",
    );
    expect(verifiedTestCode(cookie, settings, NOW + (TEST_SESSION_SECONDS + 60) * 1000)).toBeNull();
    const [code, expiry, signature] = cookie.split(".");
    expect(
      verifiedTestCode(`${code}.${Number(expiry) + 99999}.${signature}`, settings, NOW),
    ).toBeNull();
    expect(verifiedTestCode(`TEST11111.${expiry}.${signature}`, settings, NOW)).toBeNull();
    expect(verifiedTestCode("TEST18693", settings, NOW)).toBeNull();
    // The code taken off the list ends running sessions too.
    const removed = testSessionSettings({
      META_TEST_ACCESS_KEY: settings.key!,
      META_TEST_EVENT_CODES: "",
    });
    expect(verifiedTestCode(cookie, removed, NOW)).toBeNull();
  });
});
