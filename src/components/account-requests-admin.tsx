"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./locale-provider";

type AccountRequest = {
  id: string;
  name: string;
  email: string;
  reason: string;
  status: "PENDING" | "HANDLED" | "REJECTED" | string;
  createdAt: string;
};

export function AccountRequestsAdmin({ requests }: { requests: AccountRequest[] }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(id: string, status: string) {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/account-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? t("adm.failed"));
        return;
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  const statusLabel = (status: string) =>
    status === "HANDLED"
      ? t("adm.requests.status.HANDLED")
      : status === "REJECTED"
        ? t("adm.requests.status.REJECTED")
        : t("adm.requests.status.PENDING");

  return (
    <div className="mt-8">
      {error && <p role="alert" className="mb-4 text-sm text-signal-deep">{error}</p>}
      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
          {t("adm.requests.empty")}
        </div>
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => (
            <li key={r.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="display text-lg text-ink-950">{r.name}</p>
                  <p className="font-mono text-[11px] text-ink-400">{r.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="status bg-ink-100 text-ink-600">{statusLabel(r.status)}</span>
                  <span className="font-mono text-[11px] text-ink-400">
                    {new Date(r.createdAt).toLocaleDateString(locale === "nl" ? "nl-BE" : "en-GB")}
                  </span>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">{r.reason}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {r.status !== "HANDLED" && (
                  <button type="button" disabled={busy === r.id} onClick={() => setStatus(r.id, "HANDLED")} className="btn-primary px-3 py-1.5 text-xs">
                    {t("adm.requests.markHandled")}
                  </button>
                )}
                {r.status !== "REJECTED" && (
                  <button type="button" disabled={busy === r.id} onClick={() => setStatus(r.id, "REJECTED")} className="btn-ghost px-3 py-1.5 text-xs">
                    {t("adm.requests.markRejected")}
                  </button>
                )}
                {r.status !== "PENDING" && (
                  <button type="button" disabled={busy === r.id} onClick={() => setStatus(r.id, "PENDING")} className="btn-quiet px-3 py-1.5 text-xs">
                    {t("adm.requests.reopen")}
                  </button>
                )}
                <Link href="/admin/invites" className="link ml-auto text-xs">{t("adm.requests.invite")}</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
