"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  CONSENT_COOKIE,
  VISITOR_COOKIE,
  OPEN_CONSENT_EVENT,
  CONSENT_DAYS,
  VISITOR_DAYS,
  readCookie,
  writeCookie,
  deleteCookie,
} from "@/app/lib/consent";

type Consent = "granted" | "denied" | null;

// The saved choice lives in a cookie; this lets React read it safely
function subscribe(onChange: () => void) {
  window.addEventListener(OPEN_CONSENT_EVENT, onChange);
  window.addEventListener("kgrc:consent-changed", onChange);
  return () => {
    window.removeEventListener(OPEN_CONSENT_EVENT, onChange);
    window.removeEventListener("kgrc:consent-changed", onChange);
  };
}

function savedConsent(): Consent {
  const saved = readCookie(CONSENT_COOKIE);
  if (saved === "granted" || saved === "denied") return saved;
  // Browsers with Global Privacy Control count as "declined" until the
  // visitor opts in themselves through "Cookie settings"
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean })
    .globalPrivacyControl;
  return gpc ? "denied" : null;
}

export default function Analytics() {
  const pathname = usePathname();
  const consent = useSyncExternalStore(subscribe, savedConsent, () => "denied" as Consent);
  const [reopened, setReopened] = useState(false);

  // "Cookie settings" reopens the banner even after a choice was made
  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  // Count the page view, only with consent, never on portal pages
  useEffect(() => {
    if (consent !== "granted" || pathname.startsWith("/portal")) return;
    if (!readCookie(VISITOR_COOKIE)) {
      writeCookie(VISITOR_COOKIE, crypto.randomUUID(), VISITOR_DAYS);
    }
    fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [consent, pathname]);

  function choose(choice: "granted" | "denied") {
    writeCookie(CONSENT_COOKIE, choice, CONSENT_DAYS);
    if (choice === "denied") deleteCookie(VISITOR_COOKIE);
    setReopened(false);
    window.dispatchEvent(new Event("kgrc:consent-changed"));
  }

  const showBanner =
    (consent === null || reopened) && !pathname.startsWith("/portal");
  if (!showBanner) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-2xl rounded-2xl border border-black/10 dark:border-white/15 bg-white/90 dark:bg-black/85 p-5 text-sm shadow-xl backdrop-blur-xl sm:p-6"
    >
      <p className="font-semibold">Can we count your visit?</p>
      <p className="mt-1.5 leading-relaxed text-black/70 dark:text-white/70">
        With your permission, we store one cookie with a random ID so we can
        count how many people visit and how often they come back. It
        doesn&apos;t identify you, isn&apos;t shared with anyone, and isn&apos;t
        used for ads. Read our{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => choose("denied")}
          className="rounded-lg border border-black/15 dark:border-white/20 px-4 py-2 font-semibold transition hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/30"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className="rounded-lg border border-black/15 dark:border-white/20 px-4 py-2 font-semibold transition hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/30"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
