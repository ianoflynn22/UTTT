import { createServerFn } from "@tanstack/react-start";

// Measurement IDs are public by design; served from a server secret so it can be changed without code edits.
export const getGaId = createServerFn({ method: "GET" }).handler(async () => {
  return { id: process.env["GOOGLE_ANALYTICS_MEASUREMENT_ID"] ?? null };
});

export const CONSENT_KEY = "uttt-analytics-consent";

type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; __utttGa?: boolean };

/** Countries where Google's consent message (AdSense Privacy & messaging) asks first: EEA, UK and Switzerland. */
const CONSENT_REGIONS = [
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "GB",
  "CH",
];

/**
 * Inline <head> script, run before adsbygoogle.js and gtag.js. Sets Google consent mode defaults:
 * denied in the EEA/UK/CH until the visitor answers Google's consent message (which updates consent
 * mode itself), granted elsewhere. A visitor who turned analytics off on /privacy is denied everywhere.
 */
export const CONSENT_DEFAULTS_SCRIPT = `window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments)};
var d={ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied"};
var off=false;try{off=localStorage.getItem(${JSON.stringify(CONSENT_KEY)})==="no"}catch(e){}
gtag("consent","default",Object.assign({},d,{region:${JSON.stringify(CONSENT_REGIONS)},wait_for_update:500}));
gtag("consent","default",off?d:{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"});`;

/** Visitor's own opt-out from /privacy (on top of Google's consent message). */
export function setAnalyticsOptOut(off: boolean) {
  const w = window as W;
  localStorage.setItem(CONSENT_KEY, off ? "no" : "yes");
  w.gtag?.("consent", "update", { analytics_storage: off ? "denied" : "granted" });
}

export async function initAnalytics() {
  const w = window as W;
  if (w.__utttGa) return;
  w.__utttGa = true;
  const { id } = await getGaId();
  if (!id || !/^G-[A-Z0-9]+$/i.test(id)) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(s);
  w.dataLayer = w.dataLayer || [];
  w.gtag =
    w.gtag ||
    function () {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
  w.gtag("set", "developer_id.dZjgwMW", true);
  w.gtag("js", new Date());
  w.gtag("config", id);
}

export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  (window as W).gtag?.("event", event, params);
}
