"use client";

import { openConsentBanner } from "@/app/lib/consent";

export default function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={openConsentBanner}
      className="underline underline-offset-4 hover:text-black dark:hover:text-white transition-colors duration-300"
    >
      Cookie settings
    </button>
  );
}
