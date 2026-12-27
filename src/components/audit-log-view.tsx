"use client";

import { useLocale } from "./locale-provider";

type AuditEntry = {
  id: string;
  action: string;
  entity: string | null;
  entityId: string | null;
  createdAt: string;
  user: { name: string; email: string } | null;
};

export function AuditLogView({ logs }: { logs: AuditEntry[] }) {
  const { t, locale } = useLocale();
  return (
    <div>
      <span className="chip">{t("admin.hub")}</span>
      <h1 className="display mt-4 text-4xl text-ink-950">{t("admin.audit")}</h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">{t("adm.audit.subtitle")}</p>

      <div className="mt-8 space-y-2">
        {logs.map((l) => (
          <div key={l.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium text-ink-950">{l.action}</p>
              <p className="font-mono text-[11px] text-ink-400">
                {l.entity ?? "—"} {l.entityId ? `· ${l.entityId.slice(0, 8)}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-ink-600">{l.user?.name ?? t("adm.audit.system")}</p>
              <p className="font-mono text-[11px] text-ink-400">
                {new Date(l.createdAt).toLocaleString(locale === "nl" ? "nl-BE" : "en-GB")}
              </p>
            </div>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
            {t("adm.audit.empty")}
          </div>
        )}
      </div>
    </div>
  );
}
