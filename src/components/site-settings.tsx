"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_LABELS, translate, type Locale } from "@/lib/i18n";

type TripOption = { id: string; title: string; slug: string; isPublic: boolean };

export function SiteSettings({
  locale,
  headline,
  subheadline,
  featuredTripId,
  trips,
  canEdit,
  webhookConfigured,
}: {
  locale: Locale;
  headline: string | null;
  subheadline: string | null;
  featuredTripId: string | null;
  trips: TripOption[];
  canEdit: boolean;
  webhookConfigured: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [nextLocale, setNextLocale] = useState<Locale>(locale);
  const [nextHeadline, setNextHeadline] = useState(headline ?? "");
  const [nextSubheadline, setNextSubheadline] = useState(subheadline ?? "");
  const [nextFeatured, setNextFeatured] = useState(featuredTripId ?? "");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [hookBusy, setHookBusy] = useState(false);
  const [hookMessage, setHookMessage] = useState<string | null>(null);
  const [hookError, setHookError] = useState<string | null>(null);
  const [hasWebhook, setHasWebhook] = useState(webhookConfigured);

  async function saveWebhook(clear = false) {
    setHookBusy(true);
    setHookMessage(null);
    setHookError(null);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clear ? { clear: true } : { webhookUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHookError(data.error ?? translate(locale, "notif.failed"));
        return;
      }
      setHasWebhook(!!data.configured);
      setWebhookUrl("");
      setHookMessage(translate(locale, clear ? "notif.removed" : "notif.saved"));
    } finally {
      setHookBusy(false);
    }
  }

  async function sendTest() {
    setHookBusy(true);
    setHookMessage(null);
    setHookError(null);
    try {
      const res = await fetch("/api/admin/notifications", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHookError(data.error ?? translate(locale, "notif.testFailed"));
        return;
      }
      setHookMessage(translate(locale, "notif.testSent"));
    } finally {
      setHookBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locale: nextLocale,
        homepageHeadline: nextHeadline.trim() || null,
        homepageSubheadline: nextSubheadline.trim() || null,
        featuredTripId: nextFeatured || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage(data.error ?? translate(nextLocale, "adm.saveFailed"));
      return;
    }
    setMessage(translate(nextLocale, "site.saved"));
    router.refresh();
  }

  return (
    <div>
      <span className="chip">{translate(locale, "admin.site")}</span>
      <h1 className="display mt-4 text-4xl text-ink-950">{translate(locale, "site.title")}</h1>

      {!canEdit && (
        <p className="mt-6 rounded-lg border border-ink-950/15 bg-surface px-4 py-3 text-sm text-ink-600">
          {translate(locale, "site.onlyOwners")}
        </p>
      )}

      {message && (
        <p role="status" className="mt-4 max-w-2xl rounded-lg border border-moss/30 bg-moss/5 px-3 py-2 text-sm text-moss">
          {message}
        </p>
      )}

      <form onSubmit={save} className="mt-8 max-w-2xl space-y-8">
        <fieldset disabled={!canEdit} className="space-y-8">
          <section>
            <h2 className="display text-2xl text-ink-950">{translate(locale, "site.defaultLanguage")}</h2>
            <p className="mt-1 text-sm text-ink-500">{translate(locale, "site.defaultLanguageHint")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {LOCALES.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setNextLocale(code)}
                  aria-pressed={nextLocale === code}
                  className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                    nextLocale === code
                      ? "border-signal bg-signal text-[rgb(var(--c-on-signal))]"
                      : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                  }`}
                >
                  {LOCALE_LABELS[code]}
                </button>
              ))}
            </div>
          </section>

          <section className="border-t rule pt-8">
            <h2 className="display text-2xl text-ink-950">{translate(locale, "site.homepage")}</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="site-headline" className="label">
                  {translate(locale, "site.headline")}
                </label>
                <input
                  id="site-headline"
                  value={nextHeadline}
                  onChange={(e) => setNextHeadline(e.target.value)}
                  className="field"
                />
                <p className="mt-1 text-xs text-ink-400">{translate(locale, "site.headlineHint")}</p>
              </div>
              <div>
                <label htmlFor="site-subheadline" className="label">
                  {translate(locale, "site.subheadline")}
                </label>
                <textarea
                  id="site-subheadline"
                  rows={3}
                  value={nextSubheadline}
                  onChange={(e) => setNextSubheadline(e.target.value)}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="site-featured" className="label">
                  {translate(locale, "site.featuredTrip")}
                </label>
                <select
                  id="site-featured"
                  value={nextFeatured}
                  onChange={(e) => setNextFeatured(e.target.value)}
                  className="field"
                >
                  <option value="">{translate(locale, "site.featuredNone")}</option>
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                      {t.isPublic ? "" : ` (${translate(locale, "adm.status.private")})`}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-ink-400">{translate(locale, "site.featuredHint")}</p>
              </div>
            </div>
          </section>

          <button type="submit" disabled={busy || !canEdit} className="btn-primary">
            {busy ? translate(locale, "site.saving") : translate(locale, "site.save")}
          </button>
        </fieldset>
      </form>

      {canEdit && (
        <section className="mt-10 max-w-2xl border-t rule pt-8">
          <h2 className="display text-2xl text-ink-950">{translate(locale, "notif.title")}</h2>
          <p className="mt-1 text-sm text-ink-500">{translate(locale, "notif.hint")}</p>
          <p className="mt-3 text-sm text-ink-600">
            {hasWebhook ? translate(locale, "notif.configured") : translate(locale, "notif.notConfigured")}
          </p>
          {hookMessage && <p role="status" className="mt-3 text-sm text-moss">{hookMessage}</p>}
          {hookError && <p role="alert" className="mt-3 text-sm text-danger">{hookError}</p>}
          <div className="mt-4 space-y-2">
            <label htmlFor="notif-webhook" className="label">{translate(locale, "notif.webhookLabel")}</label>
            <input
              id="notif-webhook"
              type="password"
              autoComplete="off"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder={translate(locale, "notif.placeholder")}
              className="field"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={hookBusy || !webhookUrl.trim()} onClick={() => saveWebhook(false)} className="btn-primary text-xs">
              {hookBusy ? translate(locale, "site.saving") : translate(locale, "notif.save")}
            </button>
            <button type="button" disabled={hookBusy || !hasWebhook} onClick={sendTest} className="btn-ghost text-xs">
              {translate(locale, "notif.test")}
            </button>
            {hasWebhook && (
              <button type="button" disabled={hookBusy} onClick={() => saveWebhook(true)} className="btn-quiet text-xs text-signal-deep">
                {translate(locale, "notif.remove")}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
