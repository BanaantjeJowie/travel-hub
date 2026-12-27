"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./locale-provider";

type Location = {
  id: string;
  name: string;
  slug: string;
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
};

export function LocationsAdmin({ locations }: { locations: Location[] }) {
  const router = useRouter();
  const { t } = useLocale();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/locations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug,
        country: country || null,
        city: city || null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? t("adm.createFailed"));
      return;
    }
    setName("");
    setSlug("");
    setCountry("");
    setCity("");
    setLatitude("");
    setLongitude("");
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(true);
    await fetch(`/api/locations/${id}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="mt-8 space-y-8">
      <form onSubmit={create} className="panel max-w-3xl space-y-4 p-6">
        <h2 className="display text-xl text-ink-950">{t("adm.locations.new")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="loc-name" className="label">
              {t("adm.name")}
            </label>
            <input
              id="loc-name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slug) {
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .normalize("NFD")
                      .replace(/[\u0300-\u036f]/g, "")
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-+|-+$/g, ""),
                  );
                }
              }}
              className="field"
            />
          </div>
          <div>
            <label htmlFor="loc-slug" className="label">
              {t("adm.slug")}
            </label>
            <input id="loc-slug" required value={slug} onChange={(e) => setSlug(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="loc-city" className="label">
              {t("adm.city")}
            </label>
            <input id="loc-city" value={city} onChange={(e) => setCity(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="loc-country" className="label">
              {t("adm.country")}
            </label>
            <input id="loc-country" value={country} onChange={(e) => setCountry(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="loc-lat" className="label">
              {t("adm.locations.lat")}
            </label>
            <input id="loc-lat" type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="loc-lng" className="label">
              {t("adm.locations.lng")}
            </label>
            <input id="loc-lng" type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} className="field" />
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? t("adm.saving") : t("adm.locations.create")}
        </button>
      </form>

      <div className="space-y-2">
        {locations.map((l) => (
          <div key={l.id} className="card flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium text-ink-950">{l.name}</p>
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                {[l.city, l.country].filter(Boolean).join(", ") || "—"}
                {l.latitude !== null && l.longitude !== null ? ` · ${l.latitude.toFixed(4)}, ${l.longitude.toFixed(4)}` : ""}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => remove(l.id)}
              className="btn-quiet px-2.5 py-1.5 text-xs text-signal-deep"
            >
              {t("adm.delete")}
            </button>
          </div>
        ))}
        {locations.length === 0 && (
          <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
            {t("adm.locations.empty")}
          </div>
        )}
      </div>
    </div>
  );
}
