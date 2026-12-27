"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { useLocale } from "@/components/locale-provider";

export function InviteForm() {
  const router = useRouter();
  const { t } = useLocale();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, name, password }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? t("adm.invite.failed"));
      return;
    }
    router.push("/login");
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-16">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-signal/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-moss/10 blur-3xl" />
      <div className="card relative w-full max-w-sm p-8">
        <Link href="/" className="flex items-center gap-2.5">
          <LogoMark size={32} />
          <span className="display text-2xl text-ink-950">Travel Hub</span>
        </Link>
        <h1 className="display mt-8 text-3xl text-ink-950">{t("adm.invite.title")}</h1>
        <p className="mt-2 text-sm text-ink-500">{t("adm.invite.subtitle")}</p>

        {!token ? (
          <p className="mt-8 rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
            {t("adm.invite.invalid")}
          </p>
        ) : (
          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="name" className="label">
                {t("adm.name")}
              </label>
              <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="password" className="label">
                {t("adm.invite.password")}
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
                {error}
              </p>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? t("adm.saving") : t("adm.invite.submit")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
