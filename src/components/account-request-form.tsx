"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";

export function AccountRequestForm() {
  const { t } = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, reason, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? t("request.failed"));
        return;
      }
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card relative w-full max-w-sm p-8">
        <h1 className="display text-3xl text-ink-950">{t("request.successTitle")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">{t("request.successBody")}</p>
        <Link href="/login" className="btn-primary mt-6 inline-flex">
          {t("request.backToLogin")}
        </Link>
      </div>
    );
  }

  return (
    <div className="card relative w-full max-w-sm p-8">
      <h1 className="display text-3xl text-ink-950">{t("request.title")}</h1>
      <p className="mt-2 text-sm text-ink-500">{t("request.subtitle")}</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="req-name" className="label">{t("request.name")}</label>
          <input
            id="req-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={120}
            className="field"
            autoComplete="name"
          />
        </div>
        <div>
          <label htmlFor="req-email" className="label">{t("request.email")}</label>
          <input
            id="req-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="field"
            autoComplete="email"
          />
        </div>
        <div>
          <label htmlFor="req-reason" className="label">{t("request.reason")}</label>
          <textarea
            id="req-reason"
            rows={5}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            minLength={10}
            maxLength={2000}
            placeholder={t("request.reasonPlaceholder")}
            className="field"
          />
        </div>
        <div className="hidden" aria-hidden="true">
          <label htmlFor="req-website">Website</label>
          <input id="req-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">{error}</p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? t("request.working") : t("request.submit")}
        </button>
      </form>
      <p className="mt-6 text-xs text-ink-400">
        <Link href="/login" className="link">{t("request.backToLogin")}</Link>
      </p>
    </div>
  );
}
