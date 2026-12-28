"use client";

import { useLocale } from "./locale-provider";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n";

export function LocaleToggle({ className = "" }: { className?: string }) {
  const { locale, setLocale } = useLocale();

  return (
    <div
      className={`inline-flex items-center rounded-sm border border-ink-950/25 p-0.5 ${className}`}
      role="group"
      aria-label="Taal / Language"
    >
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLocale(code)}
          aria-pressed={locale === code}
          title={LOCALE_LABELS[code]}
          className={`inline-flex min-h-[44px] min-w-[36px] items-center justify-center rounded-[3px] px-2 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
            locale === code ? "bg-signal text-[rgb(var(--c-on-signal))]" : "text-ink-500 hover:text-ink-950"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
