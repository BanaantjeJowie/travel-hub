"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "./locale-provider";
import type { DictKey } from "@/lib/i18n";

const VISITOR_SECTIONS: { title: DictKey; body: DictKey }[] = [
  { title: "help.section.trip", body: "help.section.trip.body" },
  { title: "help.section.categories", body: "help.section.categories.body" },
  { title: "help.section.language", body: "help.section.language.body" },
  { title: "help.section.theme", body: "help.section.theme.body" },
];

const EDITOR_SECTIONS: { title: DictKey; body: DictKey }[] = [
  { title: "help.section.travelers", body: "help.section.travelers.body" },
  { title: "help.section.edit", body: "help.section.edit.body" },
  { title: "help.section.admin", body: "help.section.admin.body" },
];

export function HelpButton({ className = "", isLoggedIn = false }: { className?: string; isLoggedIn?: boolean }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      trigger?.focus();
    };
  }, [open]);

  const section = (s: { title: DictKey; body: DictKey }) => (
    <section key={s.title} className="border-t rule pt-5 first:border-t-0 first:pt-0">
      <h3 className="display text-xl text-ink-950">{t(s.title)}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{t(s.body)}</p>
    </section>
  );

  const dialog = open && mounted
    ? createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("help.title")}
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:p-8"
          onClick={() => setOpen(false)}
        >
          <div
            className="my-8 w-full max-w-2xl rounded-2xl border border-ink-950/10 bg-surface p-6 shadow-lift sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="display text-3xl text-ink-950">{t("help.title")}</h2>
                <p className="mt-2 text-sm text-ink-500">{t("help.intro")}</p>
              </div>
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="btn-quiet shrink-0 px-3 py-1.5 text-xs">
                {t("help.close")} ✕
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-500">{t("help.group.visitor")}</h3>
              {VISITOR_SECTIONS.map(section)}
              {isLoggedIn && (
                <>
                  <h3 className="border-t rule pt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-500">
                    {t("help.group.editor")}
                  </h3>
                  {EDITOR_SECTIONS.map(section)}
                </>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("help.button")}
        title={t("help.button")}
        className={`inline-flex h-11 w-11 items-center justify-center rounded-sm border border-ink-950/15 text-ink-700 transition-colors hover:border-ink-950/40 hover:text-ink-950 ${className}`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.2a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.9-1.1 1.6v.3" />
          <path d="M12 17.2h.01" />
        </svg>
      </button>
      {dialog}
    </>
  );
}
