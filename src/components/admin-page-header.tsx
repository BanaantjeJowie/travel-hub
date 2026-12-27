"use client";

import type { DictKey } from "@/lib/i18n";
import { useLocale } from "./locale-provider";

export function AdminPageHeader({
  chip,
  title,
  description,
}: {
  chip: DictKey;
  title: DictKey;
  description?: DictKey;
}) {
  const { t } = useLocale();
  return (
    <div>
      <span className="chip">{t(chip)}</span>
      <h1 className="display mt-4 text-4xl text-ink-950">{t(title)}</h1>
      {description && <p className="mt-3 max-w-xl text-sm text-ink-500">{t(description)}</p>}
    </div>
  );
}
