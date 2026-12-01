// Cookie names and helpers for the analytics consent banner.
// The helpers that touch `document` only run in the browser.

export const CONSENT_COOKIE = "kgrc_consent"; // "granted" | "denied"
export const VISITOR_COOKIE = "kgrc_vid";     // random anonymous ID
export const OPEN_CONSENT_EVENT = "kgrc:open-consent";

export const CONSENT_DAYS = 180; // ask again after about 6 months
export const VISITOR_DAYS = 365;

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readCookie(name: string) {
  const match = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export function writeCookie(name: string, value: string, days: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${days * 86400}; Path=/; SameSite=Lax${secure}`;
}

export function deleteCookie(name: string) {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
}

// Lets any button (e.g. "Cookie settings" in the footer) reopen the banner
export function openConsentBanner() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
