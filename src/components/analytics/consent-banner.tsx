"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE,
  OPEN_CONSENT_EVENT,
  TEST_CODE,
  TEST_COOKIE,
  TRACKER_COOKIES,
  type Consent,
} from "@/lib/analytics/consent";
import { trackPageView } from "@/lib/analytics/meta-events";

/** A tracker's <head> snippet, run only after Accept. */
export interface TrackerSnippet {
  id: string;
  code: string;
}

function setCookie(name: string, value: string, maxAge: number | null) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  const age = maxAge === null ? "" : `; Max-Age=${maxAge}`;
  document.cookie = `${name}=${value}; Path=/; SameSite=Lax${age}${secure}`;
}

/** Removes the trackers' cookies from this host and its parent domain (e.g. .haircraft.in). */
function clearTrackerCookies() {
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => TRACKER_COOKIES.some((pattern) => pattern.test(name)));
  const parts = location.hostname.split(".");
  const domains = [
    "",
    ...parts.slice(1).map((_, i) => `; Domain=.${parts.slice(i + 1).join(".")}`),
  ];
  for (const name of names)
    for (const domain of domains) document.cookie = `${name}=; Path=/; Max-Age=0${domain}`;
}

/** Runs the trackers' snippets now (after Accept), once each. */
function startTrackers(snippets: TrackerSnippet[]) {
  for (const snippet of snippets) {
    if (document.getElementById(snippet.id)) continue;
    const script = document.createElement("script");
    script.id = snippet.id;
    script.text = snippet.code;
    document.head.appendChild(script);
  }
  // Meta's PageView for the page the visitor is on (the next ones follow page changes).
  trackPageView(location.pathname + location.search);
}

/**
 * The cookie banner (owner, 2026-11-30: opt-in, every tracker). Shown until the visitor
 * chooses; Accept starts Google Tag Manager, Clarity and Meta at once (no reload); Decline
 * keeps them off. "Cookie settings" in the footer opens it again: withdrawing consent
 * stops Meta, removes the trackers' cookies and reloads the page without them.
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

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    const test = new URLSearchParams(location.search).get("meta_test");
    if (test === "off") setCookie(TEST_COOKIE, "", 0);
    else if (test && TEST_CODE.test(test)) setCookie(TEST_COOKIE, test, null);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  const accept = () => {
    setCookie(CONSENT_COOKIE, "granted", CONSENT_MAX_AGE);
    setChoice("granted");
    setOpen(false);
    if (choice !== "granted") startTrackers(snippets);
  };

  const decline = () => {
    setCookie(CONSENT_COOKIE, "denied", CONSENT_MAX_AGE);
    setOpen(false);
    if (choice === "granted") {
      // Already running: tell Meta, remove their cookies, and reload the page without them.
      const fbq = (window as { fbq?: (...args: unknown[]) => void }).fbq;
      fbq?.("consent", "revoke");
      clearTrackerCookies();
      location.reload();
      return;
    }
    setChoice("denied");
  };

  if (!open) return null;
  return (
    <section
      role="region"
      aria-labelledby="consent-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl bg-white p-5 shadow-xl ring-1 ring-deep/10 sm:inset-x-6 sm:p-6"
    >
      <h2 id="consent-title" className="font-display text-lg font-semibold text-deep">
        Cookies on HairCraft
      </h2>
      <p className="mt-2 text-sm text-muted">
        With your permission we use analytics and advertising cookies (Google, Meta and Microsoft
        Clarity) to understand how the shop is used and to show relevant ads. We never share what
        you browse about hair concerns. The shop works the same either way.{" "}
        <Link href="/privacy" className="font-medium text-deep underline underline-offset-4">
          Privacy policy
        </Link>
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={decline}
          className="rounded-full px-5 py-2.5 text-sm font-semibold text-deep ring-1 ring-deep/20 transition hover:bg-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={accept}
          className="rounded-full bg-deep px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
        >
          Accept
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
