"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function TripCreateForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [countries, setCountries] = useState("");
  const [cities, setCities] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function autoSlug(value: string) {
    setTitle(value);
    if (!slug) {
      setSlug(
        value
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, ""),
      );
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        slug,
        summary: summary || null,
        startDate: startDate || null,
        endDate: endDate || null,
        countries: countries.split(",").map((s) => s.trim()).filter(Boolean),
        cities: cities.split(",").map((s) => s.trim()).filter(Boolean),
        isPublic,
        requireApproval: true,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Aanmaken mislukt.");
      return;
    }
    setOpen(false);
    router.push(`/admin/trips/${data.trip.id}`);
    router.refresh();
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-primary">
        Nieuwe reis
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="panel max-w-2xl space-y-5 p-6">
      <div className="flex items-center justify-between">
        <h2 className="display text-xl text-ink-950">Nieuwe reis</h2>
        <button type="button" onClick={() => setOpen(false)} className="link text-sm">
          Annuleren
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="trip-title" className="label">
            Titel
          </label>
          <input id="trip-title" required value={title} onChange={(e) => autoSlug(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="trip-slug" className="label">
            Slug
          </label>
          <input id="trip-slug" required value={slug} onChange={(e) => setSlug(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="trip-summary" className="label">
            Samenvatting
          </label>
          <input id="trip-summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="trip-start" className="label">
            Startdatum
          </label>
          <input id="trip-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="trip-end" className="label">
            Einddatum
          </label>
          <input id="trip-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="trip-countries" className="label">
            Landen (komma-gescheiden)
          </label>
          <input id="trip-countries" value={countries} onChange={(e) => setCountries(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="trip-cities" className="label">
            Steden (komma-gescheiden)
          </label>
          <input id="trip-cities" value={cities} onChange={(e) => setCities(e.target.value)} className="field" />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-ink-700">
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
        Publiek zichtbaar
      </label>

      {error && (
        <p role="alert" className="rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
          {error}
        </p>
      )}

      <button type="submit" disabled={loading} className="btn-primary">
        {loading ? "Bezig…" : "Reis aanmaken"}
      </button>
    </form>
  );
}
