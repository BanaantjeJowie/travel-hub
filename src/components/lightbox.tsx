"use client";

import { useCallback, useEffect, useRef } from "react";
import { useLocale } from "./locale-provider";

export type LightboxItem = {
  id: string;
  src: string;
  alt: string;
  caption?: string | null;
  kind?: string;
};

export function Lightbox({
  items,
  index,
  onClose,
  onIndexChange,
}: {
  items: LightboxItem[];
  index: number;
  onClose: () => void;
  onIndexChange: (i: number) => void;
}) {
  const { t } = useLocale();
  const item = items[index];
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const next = useCallback(() => onIndexChange((index + 1) % items.length), [index, items.length, onIndexChange]);
  const prev = useCallback(() => onIndexChange((index - 1 + items.length) % items.length), [index, items.length, onIndexChange]);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), video[controls]',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, onClose]);

  if (!item) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={item.caption ?? item.alt}
      className="fixed inset-0 z-50 flex flex-col bg-black/95"
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white/80 sm:px-6">
        <span className="font-mono text-[11px] uppercase tracking-wider">
          {index + 1} / {items.length}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          {t("lightbox.close")} ✕
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-2 pb-2 sm:px-14">
        {items.length > 1 && (
          <button
            type="button"
            aria-label={t("lightbox.prev")}
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            className="absolute left-1 z-10 rounded-full bg-white/10 px-3 py-6 text-2xl text-white transition-colors hover:bg-white/20 sm:left-3"
          >
            ‹
          </button>
        )}

        {item.kind === "VIDEO" ? (
          <video
            key={item.id}
            src={item.src}
            controls
            autoPlay
            playsInline
            onClick={(e) => e.stopPropagation()}
            className="max-h-full max-w-full rounded-lg bg-black object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.src}
            alt={item.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-full max-w-full rounded-lg object-contain"
          />
        )}

        {items.length > 1 && (
          <button
            type="button"
            aria-label={t("lightbox.next")}
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            className="absolute right-1 z-10 rounded-full bg-white/10 px-3 py-6 text-2xl text-white transition-colors hover:bg-white/20 sm:right-3"
          >
            ›
          </button>
        )}
      </div>

      {item.caption && (
        <p className="px-4 pb-4 text-center text-sm text-white/80 sm:px-6" onClick={(e) => e.stopPropagation()}>
          {item.caption}
        </p>
      )}
    </div>
  );
}
