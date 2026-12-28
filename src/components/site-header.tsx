"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/logo-mark";
import { ThemeToggle } from "./theme-toggle";
import { Avatar } from "./avatar";
import { LocaleToggle } from "./locale-toggle";
import { HelpButton } from "./help-button";
import { useLocale } from "./locale-provider";

export function SiteHeader({ user }: { user: { id: string; name: string; avatarKey: string | null } | null }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!menuOpen) return;
    const first = menuRef.current?.querySelector<HTMLElement>("a, button");
    first?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const navLink = (href: string, label: string, mobile = false) => (
    <Link
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      onClick={mobile ? () => setMenuOpen(false) : undefined}
      className={
        mobile
          ? `rounded-lg px-3 py-2.5 ${isActive(href) ? "bg-signal/10 font-semibold text-signal-deep" : "text-ink-700 hover:bg-ink-950/[0.05]"}`
          : `btn-quiet px-3 py-2 ${isActive(href) ? "font-semibold text-signal-deep" : ""}`
      }
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 border-b rule bg-paper/85 backdrop-blur-md">
      <div className="shell flex h-16 items-center justify-between gap-3">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-current={pathname === "/" ? "page" : undefined}>
          <LogoMark size={32} />
          <span className="display whitespace-nowrap text-[18px] leading-none text-ink-950 sm:text-[22px]">Travel Hub</span>
        </Link>

        <nav className="hidden items-center gap-1 text-sm md:flex" aria-label={t("nav.menuOpen")}>
          {navLink("/travels", t("nav.travels"))}
          {navLink("/people", t("nav.people"))}
          <HelpButton className="ml-1" isLoggedIn={!!user} />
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

        <div className="flex items-center gap-1 md:hidden">
          <LocaleToggle />
          <ThemeToggle />
          {!user && (
            <Link href="/login" className="inline-flex min-h-[44px] items-center px-2 text-xs font-medium text-ink-700">
              {t("nav.login")}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? t("nav.menuClose") : t("nav.menuOpen")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-ink-950/25 text-ink-700 transition-colors hover:border-ink-950/40 hover:text-ink-950"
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

      {menuOpen && (
        <div id="mobile-menu" ref={menuRef} className="border-t rule bg-surface md:hidden">
          <nav className="shell flex flex-col gap-1 py-3 text-sm" aria-label={t("nav.menuOpen")}>
            {navLink("/travels", t("nav.travels"), true)}
            {navLink("/people", t("nav.people"), true)}
            <div className="flex items-center gap-2 px-3 py-2">
              <HelpButton isLoggedIn={!!user} />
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
