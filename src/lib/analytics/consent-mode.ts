import { analyticsAllowed, marketingAllowed, type Consent } from "./consent";

/**
 * Google Consent Mode v2, Basic (the consultant, 2026-12-01; Google's guide:
 * developers.google.com/tag-platform/security/guides/consent). Tag Manager is never
 * loaded without consent (Basic mode: no Google tag, and no cookieless pings, before the
 * visitor chooses). When it is loaded, the same script first sets every Google consent
 * type to denied by default, then updates it from the visitor's stored choice, and only
 * then loads the container, so no Google tag ever starts before it knows the consent.
 */

export type ConsentValue = "granted" | "denied";

export interface GoogleConsent {
  analytics_storage: ConsentValue;
  ad_storage: ConsentValue;
  ad_user_data: ConsentValue;
  ad_personalization: ConsentValue;
}

/** The defaults, before any choice: everything but security (fraud protection) denied. */
export const CONSENT_DEFAULTS = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
  functionality_storage: "denied",
  personalization_storage: "denied",
  security_storage: "granted",
} as const;

/** Google's consent types for the shop's choice: analytics, and the three ad types together. */
export function googleConsent(consent: Consent | null): GoogleConsent {
  const analytics: ConsentValue = analyticsAllowed(consent) ? "granted" : "denied";
  const ads: ConsentValue = marketingAllowed(consent) ? "granted" : "denied";
  return {
    analytics_storage: analytics,
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
  };
}

/**
 * The browser code run before Tag Manager loads (once per page): defines gtag, sets the
 * defaults (denied), redacts ad identifiers while ad_storage is denied, keeps click IDs
 * out of links, then updates from the hc_consent cookie.
 */
export function consentModeScript(): string {
  const ads = JSON.stringify(googleConsent("granted"));
  const analyticsOnly = JSON.stringify(googleConsent("analytics"));
  const denied = JSON.stringify(googleConsent("denied"));
  return (
    "(function(w,d){if(w.__hcConsentMode)return;w.__hcConsentMode=1;" +
    "w.dataLayer=w.dataLayer||[];w.gtag=w.gtag||function(){w.dataLayer.push(arguments);};" +
    `w.gtag('consent','default',${JSON.stringify(CONSENT_DEFAULTS)});` +
    "w.gtag('set','ads_data_redaction',true);w.gtag('set','url_passthrough',false);" +
    "var c='';d.cookie.split(';').forEach(function(p){p=p.trim();if(p.indexOf('hc_consent=')===0)c=p.slice(11);});" +
    `w.gtag('consent','update',c==='granted'?${ads}:c==='analytics'?${analyticsOnly}:${denied});` +
    "})(window,document);"
  );
}

type Gtag = (...args: unknown[]) => void;

/** Tells Google tags already on the page that the choice changed (no-op without Tag Manager). */
export function updateGoogleConsent(consent: Consent | null): boolean {
  const gtag = (window as { gtag?: Gtag }).gtag;
  if (typeof gtag !== "function") return false;
  gtag("consent", "update", googleConsent(consent));
  return true;
}
