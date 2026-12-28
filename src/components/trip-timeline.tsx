"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Lightbox, type LightboxItem } from "./lightbox";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { formatDate, formatTime } from "@/lib/i18n";
import { routeDistanceKm, tripDurationDays } from "@/lib/trip-stats";
import { useLocale } from "./locale-provider";
import { TravelersPanel } from "./travelers-panel";
import type { PersonLite } from "@/lib/types";
import { PersonAvatar } from "./person-avatar";

const TripMap = dynamic(() => import("./trip-map").then((m) => m.TripMap), {
  ssr: false,
  loading: () => <div className="h-[320px] w-full animate-pulse rounded-xl bg-ink-100 sm:h-[420px]" aria-label="Kaart wordt geladen" />,
});

type Media = {
  id: string;
  kind: string;
  originalName: string;
  title: string | null;
  status: string;
  takenAt: string | null;
};

type Event = {
  id: string;
  title: string;
  body: string | null;
  category: string | null;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  occurredAt: string | null;
  status: string;
  author: { name: string } | null;
  media: Media[];
  travelers: { id: string; person: PersonLite }[];
};

type Trip = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  intro: string | null;
  info: string | null;
  coverKey: string | null;
  startDate: string | null;
  endDate: string | null;
  countries: string[];
  cities: string[];
  isPublic: boolean;
  requireApproval: boolean;
  author: { id: string; name: string; avatarKey: string | null } | null;
};

function toLocalInput(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function categoryColor(category: string | null | undefined): string {
  const cat = getCategory(category);
  return cat ? `rgb(var(${cat.colorVar}))` : "rgb(var(--c-ink-400))";
}

export function TripTimeline({
  trip,
  events,
  travelers,
  allPeople,
  canEdit,
}: {
  trip: Trip;
  events: Event[];
  travelers: { id: string; person: PersonLite }[];
  allPeople: PersonLite[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const { t, locale } = useLocale();

  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);
  const [editingTrip, setEditingTrip] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [travelerFilter, setTravelerFilter] = useState("");

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (categoryFilter && ev.category !== categoryFilter) return false;
      if (travelerFilter && !ev.travelers.some((tr) => tr.person.id === travelerFilter)) return false;
      if (!q) return true;
      return [ev.title, ev.body, ev.locationName, ev.category].some((v) => (v ?? "").toLowerCase().includes(q));
    });
  }, [events, query, categoryFilter, travelerFilter]);

  const mediaCount = useMemo(() => events.reduce((n, ev) => n + ev.media.length, 0), [events]);
  const distanceKm = useMemo(() => routeDistanceKm(events), [events]);
  const days = useMemo(
    () => tripDurationDays(trip.startDate, trip.endDate, events.map((ev) => ev.occurredAt)),
    [trip.startDate, trip.endDate, events],
  );
  const hasCoords = useMemo(() => events.some((ev) => ev.latitude !== null && ev.longitude !== null), [events]);

  const [intro, setIntro] = useState(trip.intro ?? "");
  const [info, setInfo] = useState(trip.info ?? "");
  const [summary, setSummary] = useState(trip.summary ?? "");

  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newCategory, setNewCategory] = useState<string>("");
  const [newLat, setNewLat] = useState<number | null>(null);
  const [newLng, setNewLng] = useState<number | null>(null);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [exifHint, setExifHint] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`travelhub-draft-${trip.id}`);
      if (!raw) return;
      const draft = JSON.parse(raw) as { title?: string; body?: string; date?: string; location?: string; category?: string };
      if (draft.title) setNewTitle(draft.title);
      if (draft.body) setNewBody(draft.body);
      if (draft.date) setNewDate(draft.date);
      if (draft.location) setNewLocation(draft.location);
      if (draft.category) setNewCategory(draft.category);
    } catch {
      /* geen draft */
    }
  }, [trip.id]);

  useEffect(() => {
    if (!canEdit) return;
    const draft = { title: newTitle, body: newBody, date: newDate, location: newLocation, category: newCategory };
    try {
      if (newTitle || newBody || newDate || newLocation || newCategory) {
        window.localStorage.setItem(`travelhub-draft-${trip.id}`, JSON.stringify(draft));
      } else {
        window.localStorage.removeItem(`travelhub-draft-${trip.id}`);
      }
    } catch {
      /* opslag niet beschikbaar */
    }
  }, [canEdit, trip.id, newTitle, newBody, newDate, newLocation, newCategory]);

  const cardRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onScroll() {
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const scrolled = -rect.top;
      const ratio = total <= 0 ? (rect.top < 0 ? 1 : 0) : Math.min(1, Math.max(0, scrolled / total));
      setProgress(ratio);
      setShowTop(window.scrollY > 600);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const scrollToEvent = useCallback((id: string) => {
    const el = cardRefs.current.get(id);
    if (!el) return;
    setActiveId(id);
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  async function handleFilesSelected(files: File[]) {
    setNewFiles(files);
    setExifHint(null);
    const first = files.find((f) => f.type.startsWith("image/"));
    if (!first) return;
    try {
      const exifr = (await import("exifr")).default;
      const exif = await exifr.parse(first, { gps: true, tiff: true, exif: true });
      if (!exif) return;
      const hints: string[] = [];
      const taken =
        exif.DateTimeOriginal instanceof Date
          ? exif.DateTimeOriginal
          : exif.CreateDate instanceof Date
            ? exif.CreateDate
            : null;
      if (taken && !newDate) {
        setNewDate(toLocalInput(taken.toISOString()));
        hints.push(t("trip.date"));
      }
      if (typeof exif.latitude === "number" && typeof exif.longitude === "number" && !newLocation) {
        setNewLat(exif.latitude);
        setNewLng(exif.longitude);
        hints.push(t("trip.place2"));
      }
      if (hints.length > 0) setExifHint(`${t("trip.exifHint")} ${hints.join(` ${t("trip.and")} `)}.`);
    } catch {
      /* geen exif */
    }
  }

  async function uploadCover(file: File | null) {
    if (!file) return;
    setCoverUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/trips/${trip.id}/cover`, { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? t("trip.coverFailed"));
      } else {
        router.refresh();
      }
    } finally {
      setCoverUploading(false);
    }
  }

  async function removeCover() {
    if (!window.confirm(t("trip.confirm.deleteCover"))) return;
    setCoverUploading(true);
    await fetch(`/api/trips/${trip.id}/cover`, { method: "DELETE" });
    setCoverUploading(false);
    router.refresh();
  }

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? t("trip.actionFailed"));
      return null;
    }
    router.refresh();
    return data;
  }

  async function saveTrip() {
    const data = await call(`/api/trips/${trip.id}`, "PATCH", { intro, info, summary: summary || null });
    if (data) setEditingTrip(false);
  }

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const data = await call(`/api/trips/${trip.id}/events`, "POST", {
      title: newTitle,
      body: newBody || null,
      category: newCategory || null,
      locationName: newLocation || null,
      latitude: newLat,
      longitude: newLng,
      occurredAt: newDate || null,
    });
    if (!data) return;

    const eventId = data.event.id as string;
    if (newFiles.length > 0) {
      setUploading(true);
      try {
        for (let i = 0; i < newFiles.length; i++) {
          setUploadProgress(`${i + 1} / ${newFiles.length}`);
          const form = new FormData();
          form.append("files", newFiles[i]);
          const res = await fetch(`/api/events/${eventId}/media`, { method: "POST", body: form });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setError(err.error ?? t("trip.uploadFailed"));
            break;
          }
        }
      } finally {
        setUploading(false);
        setUploadProgress(null);
      }
    }

    setNewTitle("");
    setNewBody("");
    setNewDate("");
    setNewLocation("");
    setNewCategory("");
    setNewLat(null);
    setNewLng(null);
    setExifHint(null);
    setNewFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
    try {
      window.localStorage.removeItem(`travelhub-draft-${trip.id}`);
    } catch {
      /* opslag niet beschikbaar */
    }
    router.refresh();
  }

  const mapPoints = useMemo(
    () =>
      filteredEvents
        .filter((ev) => typeof ev.latitude === "number" && typeof ev.longitude === "number")
        .map((ev) => ({
          id: ev.id,
          name: ev.title,
          latitude: ev.latitude as number,
          longitude: ev.longitude as number,
          label: ev.locationName,
          date: ev.occurredAt ? formatDate(ev.occurredAt, locale) : null,
          category: ev.category,
        })),
    [filteredEvents, locale],
  );

  const clearFilters = useCallback(() => {
    setQuery("");
    setCategoryFilter("");
    setTravelerFilter("");
  }, []);

  function openLightbox(media: Media[], index: number, momentTitle: string) {
    setLightbox({
      items: media.map((m, i) => ({
        id: m.id,
        src: `/api/media/${m.id}/file?v=original`,
        alt: m.title ?? `${momentTitle} — ${i + 1}`,
        caption: m.title,
        kind: m.kind,
      })),
      index,
    });
  }

  return (
    <div>
      {/* Scroll progress bar */}
      <div
        className="fixed left-0 top-0 z-50 h-[3px] w-full bg-transparent"
        role="progressbar"
        aria-label={t("trip.progress")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div
          className="h-full bg-signal transition-[width] duration-150 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Hero */}
      <section className="border-b rule">
        {trip.coverKey && (
          <div className="relative h-[32vh] min-h-[200px] max-h-[560px] w-full overflow-hidden bg-ink-900 sm:h-[42vh] sm:min-h-[260px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/trips/${trip.id}/cover/file`} alt={trip.title} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          </div>
        )}
        <div className="shell py-10 sm:py-12 lg:py-16">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip">
              {trip.startDate ? formatDate(trip.startDate, locale) : t("trip.dateTbd")}
              {trip.endDate ? ` – ${formatDate(trip.endDate, locale)}` : ""}
            </span>
            {trip.countries.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
          <h1 className="display mt-5 max-w-3xl text-[clamp(2rem,7vw,4rem)] leading-[1.05] text-ink-950">
            {trip.title}
          </h1>
          {trip.summary && <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-600 sm:text-lg">{trip.summary}</p>}
          {events.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-500">
              {days !== null && (
                <span><span className="font-semibold text-ink-800">{days}</span> {t("trip.stats.days")}</span>
              )}
              <span><span className="font-semibold text-ink-800">{events.length}</span> {t("trip.moments")}</span>
              <span><span className="font-semibold text-ink-800">{mediaCount}</span> {t("home.media")}</span>
            </div>
          )}
          {trip.cities.length > 0 || distanceKm > 0 ? (
            <p className="mt-4 text-sm text-ink-500">
              {trip.cities.length > 0 && `${trip.cities.length} ${t("trip.stats.cities")}`}
              {trip.cities.length > 0 && distanceKm > 0 ? " · " : ""}
              {distanceKm > 0 &&
                t("trip.stats.kilometres").replace(
                  "{value}",
                  distanceKm.toLocaleString(locale === "nl" ? "nl-BE" : "en-GB"),
                )}
            </p>
          ) : null}
          {trip.author && (
            <div className="mt-5 flex items-center gap-2.5">
              {trip.author.avatarKey ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/users/${trip.author.id}/avatar/file`}
                  alt={trip.author.name}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-signal/15 text-xs font-semibold text-signal">
                  {trip.author.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="text-sm text-ink-500">
                {t("trip.by")} <span className="font-medium text-ink-800">{trip.author.name}</span>
              </span>
            </div>
          )}

          {canEdit && (
            <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
              <a href="#new-moment" className="btn-primary px-4 py-2 text-xs">
                + {t("trip.newMoment")}
              </a>
              <button type="button" onClick={() => setEditingTrip((v) => !v)} className="btn-ghost text-xs">
                {editingTrip ? t("trip.close") : t("trip.editTripInfo")}
              </button>
              <label className="btn-ghost cursor-pointer text-xs focus-within:ring-2 focus-within:ring-signal/50">
                {coverUploading ? t("trip.uploading") : trip.coverKey ? t("trip.cover.replace") : t("trip.cover.add")}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={coverUploading}
                  onChange={(e) => uploadCover(e.target.files?.[0] ?? null)}
                />
              </label>
              {trip.coverKey && (
                <button
                  type="button"
                  onClick={removeCover}
                  disabled={coverUploading}
                  className="btn-quiet text-xs text-signal-deep"
                >
                  {t("trip.cover.remove")}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {editingTrip && canEdit && (
        <section className="border-b rule bg-surface">
          <div className="shell max-w-2xl space-y-4 py-8">
            <div>
              <label htmlFor="t-summary" className="label">
                {t("trip.summary")}
              </label>
              <input id="t-summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="t-intro" className="label">
                {t("trip.introLabel")}
              </label>
              <textarea id="t-intro" rows={4} value={intro} onChange={(e) => setIntro(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="t-info" className="label">
                {t("trip.infoLabel")}
              </label>
              <textarea id="t-info" rows={4} value={info} onChange={(e) => setInfo(e.target.value)} className="field" />
            </div>
            <button type="button" disabled={busy} onClick={saveTrip} className="btn-primary">
              {busy ? t("trip.saving") : t("trip.save")}
            </button>
          </div>
        </section>
      )}

      {/* Intro + info */}
      {(trip.intro || trip.info) && (
        <section className="border-b rule">
          <div className="shell grid gap-8 py-10 sm:gap-10 sm:py-12 lg:grid-cols-[1.3fr_0.7fr]">
            {trip.intro && (
              <div>
                <h2 className="display text-2xl text-ink-950">{t("trip.intro")}</h2>
                <div className="mt-4 max-w-prose whitespace-pre-line text-base leading-relaxed text-ink-700">
                  {trip.intro}
                </div>
              </div>
            )}
            {trip.info && (
              <div className="card p-5 sm:p-6">
                <h2 className="display text-2xl text-ink-950">{t("trip.info")}</h2>
                <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-600">{trip.info}</div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Travelers */}
      <TravelersPanel
        tripId={trip.id}
        travelers={travelers}
        allPeople={allPeople}
        canEdit={canEdit}
      />

      {/* Kaart met ghosttrail */}
      {mapPoints.length > 0 && (
        <section className="border-b rule" id="trip-map-anchor">
          <div className="shell py-10 sm:py-12">
            <div className="flex items-end justify-between gap-4">
              <h2 className="display text-2xl text-ink-950 sm:text-3xl">{t("trip.route")}</h2>
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-500">
                {mapPoints.length} {mapPoints.length === 1 ? t("trip.place") : t("trip.places")}
              </span>
            </div>
            <div className="mt-6">
              <TripMap points={mapPoints} activeId={activeId} onSelect={scrollToEvent} />
            </div>
            <p className="mt-3 text-xs text-ink-400">{t("trip.mapHint")}</p>
          </div>
        </section>
      )}

      {/* Timeline */}
      <section className="shell py-10 sm:py-12" ref={timelineRef}>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="display text-2xl text-ink-950 sm:text-3xl">{t("trip.underway")}</h2>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-500">
            {filteredEvents.length} {filteredEvents.length === 1 ? t("trip.moment") : t("trip.moments")}
          </span>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {canEdit && (
          <form id="new-moment" onSubmit={addEvent} className="panel mt-6 max-w-2xl scroll-mt-24 space-y-4 p-4 sm:p-6">
            <h3 className="display text-xl text-ink-950">{t("trip.newMoment")}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="e-title" className="label">
                  {t("trip.title")}
                </label>
                <input id="e-title" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="e-date" className="label">
                  {t("trip.datetime")}
                </label>
                <input id="e-date" type="datetime-local" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="e-loc" className="label">
                  {t("trip.location")}
                </label>
                <input
                  id="e-loc"
                  placeholder={t("trip.locationPlaceholder")}
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="field"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="e-cat" className="label">
                  {t("trip.category")}
                </label>
                <select id="e-cat" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="field">
                  <option value="">{t("trip.categoryNone")}</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {t(c.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="e-body" className="label">
                  {t("trip.text")}
                </label>
                <textarea id="e-body" rows={3} value={newBody} onChange={(e) => setNewBody(e.target.value)} className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="e-files" className="label">
                  {t("trip.media")}
                </label>
                <input
                  id="e-files"
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/mp4,video/quicktime"
                  onChange={(e) => handleFilesSelected(Array.from(e.target.files ?? []))}
                  className="block w-full text-sm text-ink-600 file:mr-3 file:rounded-full file:border-0 file:bg-signal file:px-4 file:py-2 file:text-xs file:font-medium file:text-[rgb(var(--c-on-signal))] hover:file:bg-signal-deep"
                />
                {newFiles.length > 0 && (
                  <p className="mt-1 text-xs text-ink-500">
                    {newFiles.length} {t("trip.selected")}
                  </p>
                )}
                {exifHint && <p className="mt-1 text-xs text-signal-deep">{exifHint}</p>}
              </div>
            </div>
            <button type="submit" disabled={busy || uploading} className="btn-primary">
              {uploading ? uploadProgress ?? t("trip.uploading") : busy ? t("trip.saving") : t("trip.addMoment")}
            </button>
          </form>
        )}

        {events.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed rule px-6 py-16 text-center">
            <p className="display text-xl text-ink-700">{t("trip.noMoments.title")}</p>
            <p className="mt-2 text-sm text-ink-500">
              {canEdit ? t("trip.noMoments.body") : t("trip.noMoments.bodyRead")}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("trip.filter.search")}
                aria-label={t("trip.filter.search")}
                className="field w-56"
              />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label={t("trip.category")}
                className="field w-auto"
              >
                <option value="">{t("trip.filter.allCategories")}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{t(c.labelKey)}</option>
                ))}
              </select>
              {travelers.length > 0 && (
                <select
                  value={travelerFilter}
                  onChange={(e) => setTravelerFilter(e.target.value)}
                  aria-label={t("travelers.title")}
                  className="field w-auto"
                >
                  <option value="">{t("trip.filter.allTravelers")}</option>
                  {travelers.map((tr) => (
                    <option key={tr.person.id} value={tr.person.id}>{tr.person.displayName}</option>
                  ))}
                </select>
              )}
              {filteredEvents.length !== events.length && (
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  {filteredEvents.length} / {events.length}
                </span>
              )}
            </div>
            {filteredEvents.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
                <p>{t("trip.filter.noResults")}</p>
                <button type="button" onClick={clearFilters} className="btn-ghost mt-3 px-4 py-2 text-xs">
                  {t("trip.filter.clear")}
                </button>
              </div>
            ) : (
          <ol className="relative mt-8 space-y-8 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-ink-200 sm:before:left-[167px]">
            {filteredEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                canEdit={canEdit}
                busy={busy}
                call={call}
                active={activeId === ev.id}
                tripTravelers={travelers}
                onOpenLightbox={openLightbox}
                onShowOnMap={() => {
                  setActiveId(ev.id);
                  document.getElementById("trip-map-anchor")?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                registerRef={(el) => {
                  if (el) cardRefs.current.set(ev.id, el);
                  else cardRefs.current.delete(ev.id);
                }}
              />
            ))}
          </ol>
            )}
          </>
        )}
      </section>

      <section className="border-t rule">
        <div className="shell flex flex-wrap items-center gap-2 py-6">
          <Link href={`/travels/${trip.slug}/print`} target="_blank" className="btn-ghost px-3 py-1.5 text-xs">
            {t("trip.print")}
          </Link>
          {hasCoords && (
            <a href={`/api/trips/${trip.id}/gpx`} className="btn-ghost px-3 py-1.5 text-xs">
              {t("trip.gpx")}
            </a>
          )}
        </div>
      </section>

      {/* Back to top */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label={t("trip.backToTop")}
        title={t("trip.backToTop")}
        className={`fixed bottom-5 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-ink-950/15 bg-surface text-ink-700 shadow-lift transition-all duration-200 hover:border-ink-950/40 hover:text-ink-950 sm:bottom-6 sm:right-6 ${
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>

      {lightbox && (
        <Lightbox
          items={lightbox.items}
          index={lightbox.index}
          onClose={() => setLightbox(null)}
          onIndexChange={(i) => setLightbox((prev) => (prev ? { ...prev, index: i } : prev))}
        />
      )}
    </div>
  );
}

function EventCard({
  event,
  canEdit,
  busy,
  call,
  active,
  tripTravelers,
  onOpenLightbox,
  onShowOnMap,
  registerRef,
}: {
  event: Event;
  canEdit: boolean;
  busy: boolean;
  call: (url: string, method: string, body?: unknown) => Promise<unknown>;
  active: boolean;
  tripTravelers: { id: string; person: PersonLite }[];
  onOpenLightbox: (media: Media[], index: number, momentTitle: string) => void;
  onShowOnMap: () => void;
  registerRef: (el: HTMLLIElement | null) => void;
}) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(event.title);
  const [body, setBody] = useState(event.body ?? "");
  const [locationName, setLocationName] = useState(event.locationName ?? "");
  const [category, setCategory] = useState(event.category ?? "");
  const [occurredAt, setOccurredAt] = useState(toLocalInput(event.occurredAt));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [addingTraveler, setAddingTraveler] = useState(false);
  const [travelerPick, setTravelerPick] = useState("");

  const cat = getCategory(event.category);
  const color = categoryColor(event.category);

  const attachedIds = new Set(event.travelers.map((tr) => tr.person.id));
  const candidates = tripTravelers.filter((tr) => !attachedIds.has(tr.person.id));

  async function save() {
    const data = await call(`/api/events/${event.id}`, "PATCH", {
      title,
      body: body || null,
      category: category || null,
      locationName: locationName || null,
      occurredAt: occurredAt || null,
    });
    if (data) setEditing(false);
  }

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      for (const f of Array.from(files)) {
        const form = new FormData();
        form.append("files", f);
        const res = await fetch(`/api/events/${event.id}/media`, { method: "POST", body: form });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setUploadError(err.error ?? t("trip.uploadFailed"));
          break;
        }
      }
    } finally {
      setUploading(false);
      router.refresh();
    }
  }

  async function removeMedia(mediaId: string) {
    if (!window.confirm(t("trip.confirm.deleteMedia"))) return;
    await fetch(`/api/media/${mediaId}`, { method: "DELETE" });
    router.refresh();
  }

  async function addTraveler() {
    if (!travelerPick) return;
    const res = await fetch(`/api/events/${event.id}/travelers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personId: travelerPick }),
    });
    if (res.ok) {
      setTravelerPick("");
      setAddingTraveler(false);
      router.refresh();
    }
  }

  async function removeTraveler(personId: string) {
    if (!window.confirm(t("trip.confirm.removeTraveler"))) return;
    await fetch(`/api/events/${event.id}/travelers?personId=${personId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <li
      ref={registerRef}
      id={`event-${event.id}`}
      className={`relative grid scroll-mt-24 gap-3 pl-7 transition-colors sm:grid-cols-[150px_1fr] sm:gap-6 sm:pl-0 ${
        active ? "rounded-xl bg-signal/[0.06]" : ""
      }`}
    >
      <span
        className="absolute left-0 top-2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-paper sm:left-[160px]"
        style={{ backgroundColor: color }}
        aria-hidden
      />

      <div className="sm:pr-4 sm:text-right">
        <p className="font-mono text-[11px] uppercase tracking-wider text-ink-500">
          {event.occurredAt ? formatDate(event.occurredAt, locale) : "—"}
        </p>
        {event.occurredAt && <p className="mt-1 text-xs text-ink-400">{formatTime(event.occurredAt, locale)}</p>}
        {event.locationName && (
          <button
            type="button"
            onClick={onShowOnMap}
            className="mt-1 inline-flex min-h-[24px] items-start gap-1 py-1 text-left font-mono text-[11px] uppercase tracking-wider text-signal underline-offset-4 hover:underline"
            title={t("trip.viewOnMap")}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="mt-0.5 shrink-0">
              <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
            </svg>
            <span>{event.locationName}</span>
          </button>
        )}
      </div>

      <div className="card min-w-0 p-4 sm:p-6">
        {editing ? (
          <div className="space-y-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="field" aria-label={t("trip.title")} />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="field"
                aria-label={t("trip.datetime")}
              />
              <input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder={t("trip.location")}
                className="field"
                aria-label={t("trip.location")}
              />
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field" aria-label={t("trip.category")}>
              <option value="">{t("trip.categoryNone")}</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.labelKey)}
                </option>
              ))}
            </select>
            <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} className="field" aria-label={t("trip.text")} />
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={save} className="btn-primary px-3 py-1.5 text-xs">
                {t("trip.save")}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="btn-ghost px-3 py-1.5 text-xs">
                {t("trip.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {cat && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-white dark:text-[#0b1220]"
                    style={{ backgroundColor: color }}
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      <path d={cat.icon} />
                    </svg>
                    {t(cat.labelKey)}
                  </span>
                )}
                <h3 className="display text-xl leading-tight text-ink-950 sm:text-2xl">{event.title}</h3>
                {canEdit && event.status !== "PUBLISHED" && (
                  <span className="status bg-ink-100 text-ink-600">{event.status.toLowerCase()}</span>
                )}
              </div>
              {canEdit && (
                <div className="flex flex-wrap gap-1.5">
                  {(event.status === "DRAFT" || event.status === "REJECTED") && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => call(`/api/events/${event.id}/submit`, "POST")}
                      className="btn-primary px-2.5 py-1 text-[11px]"
                    >
                      {t("trip.submit")}
                    </button>
                  )}
                  <button type="button" onClick={() => setEditing(true)} className="btn-quiet px-2 py-1 text-[11px]">
                    {t("trip.edit")}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(t("trip.confirm.deleteEvent"))) {
                        void call(`/api/events/${event.id}`, "DELETE");
                      }
                    }}
                    className="btn-quiet px-2 py-1 text-[11px] text-danger"
                  >
                    {t("trip.delete")}
                  </button>
                </div>
              )}
            </div>
            {event.body && (
              <div className="mt-3 max-w-prose whitespace-pre-line text-base leading-relaxed text-ink-700">
                {event.body}
              </div>
            )}
          </>
        )}

        {/* Travelers on this moment */}
        {(event.travelers.length > 0 || canEdit) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {event.travelers.map((tr) => (
              <span
                key={tr.id}
                className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full border border-ink-950/15 bg-paper px-2 py-1.5 text-xs text-ink-700"
              >
                <PersonAvatar person={tr.person} className="h-4 w-4" />
                <Link href={`/people/${tr.person.slug}`} className="inline-flex min-h-[24px] items-center py-1 hover:text-signal">{tr.person.displayName}</Link>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => removeTraveler(tr.person.id)}
                    aria-label={`${t("travelers.remove")} ${tr.person.displayName}`}
                    className="ml-0.5 inline-flex h-6 w-6 items-center justify-center text-ink-500 transition-colors hover:text-danger"
                  >
                    ✕
                  </button>
                )}
              </span>
            ))}

            {canEdit && !addingTraveler && candidates.length > 0 && (
              <button
                type="button"
                onClick={() => setAddingTraveler(true)}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-ink-950/25 px-2.5 py-1 text-xs text-ink-500 transition-colors hover:border-signal hover:text-signal"
              >
                + {t("travelers.addToEvent")}
              </button>
            )}

            {canEdit && addingTraveler && (
              <span className="inline-flex items-center gap-1.5">
                <select
                  value={travelerPick}
                  onChange={(e) => setTravelerPick(e.target.value)}
                  aria-label={t("travelers.addToEvent")}
                  className="field w-auto py-1 text-xs"
                >
                  <option value="">{t("travelers.existing")}</option>
                  {candidates.map((tr) => (
                    <option key={tr.id} value={tr.person.id}>
                      {tr.person.displayName}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={addTraveler} disabled={!travelerPick} className="btn-primary px-2.5 py-1 text-[11px]">
                  {t("trip.save")}
                </button>
                <button type="button" onClick={() => setAddingTraveler(false)} className="btn-quiet px-2 py-1 text-[11px]">
                  {t("trip.cancel")}
                </button>
              </span>
            )}
          </div>
        )}

        {event.media.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {event.media.map((m, i) => (
              <div key={m.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onOpenLightbox(event.media, i, event.title)}
                  className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-ink-100"
                  aria-label={`${t("trip.viewMoment")}: ${m.title ?? event.title}`}
                >
                  {m.kind === "VIDEO" ? (
                    <>
                      <video
                        src={`/api/media/${m.id}/file?v=original`}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white">
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </span>
                      </span>
                    </>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/media/${m.id}/file?v=thumb`}
                      alt={m.title ?? event.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  )}
                </button>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => removeMedia(m.id)}
                    aria-label={t("trip.delete")}
                    className="absolute right-1.5 top-1.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-sm text-white opacity-90 transition-opacity hover:opacity-100"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {canEdit && (
          <div className="mt-4">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded px-1 text-xs text-ink-500 hover:text-signal focus-within:ring-2 focus-within:ring-signal/50">
              {uploading ? t("trip.uploading") : t("trip.addPhotos")}
              <input
                type="file"
                multiple
                accept="image/*,video/mp4,video/quicktime"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => upload(e.target.files)}
              />
            </label>
            {uploadError && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {uploadError}
              </p>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
