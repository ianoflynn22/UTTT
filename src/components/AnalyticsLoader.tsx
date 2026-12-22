import { useEffect } from "react";
import { initAnalytics } from "@/lib/analytics";

/**
 * Loads Google Analytics on every visit. Consent is handled by Google consent mode: the defaults are set
 * in the root <head> (denied in the EEA/UK/CH), and Google's own consent message updates them, so the
 * site shows one consent prompt instead of two.
 */
export function AnalyticsLoader() {
  useEffect(() => {
    initAnalytics().catch(() => {});
  }, []);
  return null;
}
