"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "./theme-toggle";
import { Avatar } from "./avatar";
import { LocaleToggle } from "./locale-toggle";
import { HelpButton } from "./help-button";
import { useLocale } from "./locale-provider";

export function SiteHeader({
  user,
}: {
  user: { id: string; name: string; avatarKey: string | null } | null;
}) {
  const { t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b rule bg-paper/85 backdrop-blur-md">
      <div className="shell flex h-16 items-center justify-between gap-3">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <LogoMark size={32} />
          <span className="display whitespace-nowrap text-[18px] leading-none text-ink-950 sm:text-[22px]">Travel Hub</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 text-sm md:flex">
          <Link href="/travels" className="btn-quiet px-3 py-2">
            {t("nav.travels")}
          </Link>
          <Link href="/people" className="btn-quiet px-3 py-2">
            {t("nav.people")}
          </Link>
          <HelpButton className="ml-1" />
          <LocaleToggle className="ml-1" />
          <ThemeToggle className="ml-1" />
          {user ? (
            <>
              <Link href="/account" aria-label={t("nav.account")} className="ml-2 rounded-full transition-opacity hover:opacity-80">
                <Avatar userId={user.id} name={user.name} hasAvatar={!!user.avatarKey} size={32} />
              </Link>
              <Link href="/admin" className="btn-primary ml-2 px-4 py-2">
                {t("nav.admin")}
              </Link>
            </>
          ) : (
            <Link href="/login" className="btn-ghost ml-2 px-4 py-2">
              {t("nav.login")}
            </Link>
          )}
        </nav>

        {/* Mobile controls */}
        <div className="flex items-center gap-1.5 md:hidden">
          <LocaleToggle />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Menu sluiten" : "Menu openen"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-ink-950/15 text-ink-700 transition-colors hover:border-ink-950/40 hover:text-ink-950"
          >
            {menuOpen ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t rule bg-surface md:hidden">
          <nav className="shell flex flex-col gap-1 py-3 text-sm">
            <Link href="/travels" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-ink-700 hover:bg-ink-950/[0.05]">
              {t("nav.travels")}
            </Link>
            <Link href="/people" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-ink-700 hover:bg-ink-950/[0.05]">
              {t("nav.people")}
            </Link>
            <div className="flex items-center gap-2 px-3 py-2">
              <HelpButton />
              <span className="text-xs text-ink-500">{t("help.button")}</span>
            </div>
            {user ? (
              <>
                <Link href="/account" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-ink-700 hover:bg-ink-950/[0.05]">
                  <Avatar userId={user.id} name={user.name} hasAvatar={!!user.avatarKey} size={24} />
                  {t("nav.account")}
                </Link>
                <Link href="/admin" onClick={() => setMenuOpen(false)} className="btn-primary mt-1">
                  {t("nav.admin")}
                </Link>
              </>
            ) : (
              <Link href="/login" onClick={() => setMenuOpen(false)} className="btn-ghost mt-1">
                {t("nav.login")}
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
