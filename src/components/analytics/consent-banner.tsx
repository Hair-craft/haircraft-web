"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ANALYTICS_COOKIES,
  analyticsAllowed,
  CONSENT_CHANGED_KEY,
  CONSENT_COOKIE,
  consentFrom,
  CONSENT_MAX_AGE,
  MARKETING_COOKIES,
  marketingAllowed,
  OPEN_CONSENT_EVENT,
  TEST_CODE,
  TEST_COOKIE,
  type Consent,
} from "@/lib/analytics/consent";
import { updateGoogleConsent } from "@/lib/analytics/consent-mode";
import { startTrackers, type TrackerSnippet } from "@/lib/analytics/trackers";

export type { TrackerSnippet };

function setCookie(name: string, value: string, maxAge: number | null) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  const age = maxAge === null ? "" : `; Max-Age=${maxAge}`;
  document.cookie = `${name}=${value}; Path=/; SameSite=Lax${age}${secure}`;
}

/** Removes matching cookies from this host and its parent domains (e.g. .haircraft.in). */
function clearCookies(patterns: RegExp[]) {
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => patterns.some((pattern) => pattern.test(name)));
  const parts = location.hostname.split(".");
  const domains = [
    "",
    ...parts.slice(1).map((_, i) => `; Domain=.${parts.slice(i + 1).join(".")}`),
  ];
  for (const name of names)
    for (const domain of domains) document.cookie = `${name}=; Path=/; Max-Age=0${domain}`;
}

/** Lets the visitor's other open tabs know the choice changed (they follow it). */
function tellOtherTabs() {
  try {
    localStorage.setItem(CONSENT_CHANGED_KEY, String(Date.now()));
  } catch {
    // Private browsing: other tabs follow the cookie on their next event or page.
  }
}

/** true when `next` takes away a purpose `before` allowed (a withdrawal, in part or in full). */
function withdraws(before: Consent | null, next: Consent | null): boolean {
  return (
    (analyticsAllowed(before) && !analyticsAllowed(next)) ||
    (marketingAllowed(before) && !marketingAllowed(next))
  );
}

/**
 * Withdrawal (in full, or Accept all → Analytics only): Google tags get the new consent at
 * once, Meta is told and the server cancels what it hasn't sent yet (when marketing was
 * allowed), the withdrawn trackers' cookies are removed, and the page reloads without them.
 */
function withdraw(before: Consent | null, next: Consent) {
  updateGoogleConsent(next);
  if (marketingAllowed(before)) {
    const fbq = (window as { fbq?: (...args: unknown[]) => void }).fbq;
    fbq?.("consent", "revoke");
    void fetch("/bff/consent-withdrawn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      keepalive: true,
    }).catch(() => undefined);
    clearCookies(MARKETING_COOKIES);
  }
  if (analyticsAllowed(before) && !analyticsAllowed(next)) clearCookies(ANALYTICS_COOKIES);
  location.reload();
}

const LABEL: Record<Consent, string> = {
  granted: "Accept all",
  analytics: "Analytics only",
  denied: "Reject all",
};

/**
 * The cookie banner (owner, 2026-11-30: opt-in; 2026-12-01, Consent Mode v2: three
 * choices). Shown until the visitor chooses. Accept all starts Tag Manager, Clarity and
 * Meta at once (no reload); Analytics only starts Tag Manager (GA4) and Clarity with
 * Google's ad consent denied; Reject all keeps them off. "Cookie settings" in the footer
 * opens it again: a choice that takes something away stops it, removes its cookies and
 * reloads the page without it; one that adds something starts it straight away.
 * Also starts or ends a controlled test session (?meta_test=TEST12345 / ?meta_test=off).
 */
export function ConsentBanner({
  initial,
  snippets,
}: {
  initial: Consent | null;
  snippets: TrackerSnippet[];
}) {
  const [choice, setChoice] = useState<Consent | null>(initial);
  const [open, setOpen] = useState(initial === null);
  const current = useRef<Consent | null>(initial);

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    // The choice changed in another tab: follow it here too.
    const fromOtherTab = (event: StorageEvent) => {
      if (event.key !== CONSENT_CHANGED_KEY) return;
      const now = consentFrom(document.cookie);
      const before = current.current;
      setOpen(false);
      if (withdraws(before, now)) {
        updateGoogleConsent(now);
        location.reload();
        return;
      }
      current.current = now;
      setChoice(now);
      startTrackers(snippets);
    };
    window.addEventListener("storage", fromOtherTab);
    const test = new URLSearchParams(location.search).get("meta_test");
    if (test === "off") setCookie(TEST_COOKIE, "", 0);
    else if (test && TEST_CODE.test(test)) setCookie(TEST_COOKIE, test, null);
    return () => {
      window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
      window.removeEventListener("storage", fromOtherTab);
    };
  }, [snippets]);

  const choose = (next: Consent) => {
    const before = current.current;
    setCookie(CONSENT_COOKIE, next, CONSENT_MAX_AGE);
    setOpen(false);
    tellOtherTabs();
    if (withdraws(before, next)) {
      withdraw(before, next);
      return;
    }
    current.current = next;
    setChoice(next);
    // Starts only what is newly allowed; nothing collected before the choice is sent.
    startTrackers(snippets);
  };

  if (!open) return null;
  const button =
    "rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep";
  const plain = `${button} text-deep ring-1 ring-deep/20 hover:bg-sand`;
  return (
    <section
      role="region"
      aria-labelledby="consent-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl bg-white p-5 shadow-xl ring-1 ring-deep/10 sm:inset-x-6 sm:p-6"
    >
      <h2 id="consent-title" className="font-display text-lg font-semibold text-deep">
        Cookies on Hair Craft
      </h2>
      <p className="mt-2 text-sm text-muted">
        With your permission we use <strong className="font-semibold text-deep">analytics</strong>{" "}
        cookies (Google Analytics and Microsoft Clarity) to understand how the shop is used, and{" "}
        <strong className="font-semibold text-deep">advertising</strong> cookies (Meta and Google)
        to show relevant ads. We never share what you browse about hair concerns. The shop works the
        same either way.{" "}
        <Link href="/privacy" className="font-medium text-deep underline underline-offset-4">
          Privacy policy
        </Link>
      </p>
      {choice ? (
        <p className="mt-2 text-xs text-muted" data-testid="consent-current">
          Your current choice: {LABEL[choice]}
        </p>
      ) : null}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => choose("denied")} className={plain}>
          Reject all
        </button>
        <button type="button" onClick={() => choose("analytics")} className={plain}>
          Analytics only
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className={`${button} bg-deep text-white hover:bg-deep-hover`}
        >
          Accept all
        </button>
      </div>
    </section>
  );
}

/** "Cookie settings" in the footer: opens the banner to change the choice. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
    >
      Cookie settings
    </button>
  );
}
