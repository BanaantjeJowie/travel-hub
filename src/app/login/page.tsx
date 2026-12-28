"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { LocaleProvider, useLocale } from "@/components/locale-provider";
import { LocaleToggle } from "@/components/locale-toggle";
import { ThemeToggle } from "@/components/theme-toggle";

function LoginForm() {
  const router = useRouter();
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError(t("login.error"));
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-16">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-signal/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-moss/10 blur-3xl" />

      <div className="absolute right-4 top-4 flex items-center gap-1.5">
        <LocaleToggle />
        <ThemeToggle />
      </div>

      <div className="card relative w-full max-w-sm p-8">
        <Link href="/" className="flex items-center gap-2.5">
          <LogoMark size={32} />
          <span className="display text-2xl text-ink-950">Travel Hub</span>
        </Link>
        <h1 className="display mt-8 text-3xl text-ink-950">{t("login.title")}</h1>
        <p className="mt-2 text-sm text-ink-500">{t("login.subtitle")}</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className="label">
              {t("login.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
              aria-invalid={!!error}
              aria-describedby={error ? "login-error" : undefined}
            />
          </div>
          <div>
            <label htmlFor="password" className="label">
              {t("login.password")}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
              aria-invalid={!!error}
              aria-describedby={error ? "login-error" : undefined}
            />
          </div>

          {error && (
            <p id="login-error" role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? t("login.working") : t("login.title")}
          </button>
        </form>

        <p className="mt-6 text-xs text-ink-400">{t("login.note")}</p>
        <p className="mt-3 text-sm">
          <Link href="/request-account" className="link">{t("login.requestLink")}</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <LocaleProvider defaultLocale="nl">
      <LoginForm />
    </LocaleProvider>
  );
}
