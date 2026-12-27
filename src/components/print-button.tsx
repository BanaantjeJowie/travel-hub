"use client";

import { useLocale } from "./locale-provider";

export function PrintButton() {
  const { t } = useLocale();
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
      <button type="button" onClick={() => window.print()} className="btn-primary">
        {t("trip.printButton")}
      </button>
      <span className="text-xs text-ink-400">{t("trip.printHint")}</span>
    </div>
  );
}
