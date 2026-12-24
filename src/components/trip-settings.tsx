"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Trip = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  intro: string | null;
  info: string | null;
  startDate: string | null;
  endDate: string | null;
  timezone: string;
  countries: string[];
  cities: string[];
  isPublic: boolean;
  isArchived: boolean;
  requireApproval: boolean;
  coverKey: string | null;
  authorId: string | null;
  author: { id: string; name: string } | null;
  members: {
    id: string;
    role: string;
    user: { id: string; name: string; email: string } | null;
    person: { id: string; displayName: string } | null;
  }[];
  travelers: {
    id: string;
    person: { id: string; displayName: string; slug: string };
  }[];
};

type Option = { id: string; name?: string; displayName?: string; email?: string };

const ROLE_LABELS: Record<string, string> = {
  TRIP_OWNER: "Reiseigenaar",
  TRIP_ADMIN: "Reisbeheerder",
  PUBLISHER: "Publisher",
  PARTICIPANT: "Deelnemer",
};

function toDateInput(value: string | null): string {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function TripSettings({
  trip,
  users,
  people,
  canManage,
}: {
  trip: Trip;
  users: Option[];
  people: Option[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(trip.title);
  const [slug, setSlug] = useState(trip.slug);
  const [summary, setSummary] = useState(trip.summary ?? "");
  const [description, setDescription] = useState(trip.description ?? "");
  const [intro, setIntro] = useState(trip.intro ?? "");
  const [info, setInfo] = useState(trip.info ?? "");
  const [startDate, setStartDate] = useState(toDateInput(trip.startDate));
  const [endDate, setEndDate] = useState(toDateInput(trip.endDate));
  const [timezone, setTimezone] = useState(trip.timezone);
  const [countries, setCountries] = useState(trip.countries.join(", "));
  const [cities, setCities] = useState(trip.cities.join(", "));
  const [isPublic, setIsPublic] = useState(trip.isPublic);
  const [requireApproval, setRequireApproval] = useState(trip.requireApproval);
  const [authorId, setAuthorId] = useState(trip.authorId ?? "");

  const [memberMode, setMemberMode] = useState<"user" | "person" | "new">("user");
  const [userId, setUserId] = useState("");
  const [personId, setPersonId] = useState("");
  const [newPersonName, setNewPersonName] = useState("");
  const [role, setRole] = useState("PUBLISHER");
  const [coverUploading, setCoverUploading] = useState(false);

  const [travelerMode, setTravelerMode] = useState<"new" | "existing">("new");
  const [travelerName, setTravelerName] = useState("");
  const [travelerPersonId, setTravelerPersonId] = useState("");

  async function uploadCover(file: File | null) {
    if (!file) return;
    setCoverUploading(true);
    setMessage(null);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/trips/${trip.id}/cover`, { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Omslagfoto uploaden mislukt");
      } else {
        setMessage("Omslagfoto bijgewerkt");
        router.refresh();
      }
    } finally {
      setCoverUploading(false);
    }
  }

  async function removeCover() {
    setCoverUploading(true);
    await fetch(`/api/trips/${trip.id}/cover`, { method: "DELETE" });
    setCoverUploading(false);
    setMessage("Omslagfoto verwijderd");
    router.refresh();
  }

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    setMessage(null);
    setError(null);
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Actie mislukt");
      return null;
    }
    router.refresh();
    return data;
  }

  async function saveTrip(e: React.FormEvent) {
    e.preventDefault();
    const data = await call(`/api/trips/${trip.id}`, "PATCH", {
      title,
      slug,
      summary: summary || null,
      description: description || null,
      intro: intro || null,
      info: info || null,
      startDate: startDate || null,
      endDate: endDate || null,
      timezone: timezone || "Europe/Brussels",
      countries: countries.split(",").map((s) => s.trim()).filter(Boolean),
      cities: cities.split(",").map((s) => s.trim()).filter(Boolean),
      isPublic,
      requireApproval,
      authorId: authorId || null,
    });
    if (data) setMessage("Opgeslagen");
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    const payload =
      memberMode === "user"
        ? { userId, role }
        : memberMode === "person"
          ? { personId, role }
          : { displayName: newPersonName, role };
    if (memberMode === "user" && !userId) return;
    if (memberMode === "person" && !personId) return;
    if (memberMode === "new" && newPersonName.trim().length < 2) return;

    const data = await call(`/api/trips/${trip.id}/members`, "POST", payload);
    if (data) {
      setUserId("");
      setPersonId("");
      setNewPersonName("");
      setMessage("Lid toegevoegd");
    }
  }

  async function changeRole(memberId: string, nextRole: string) {
    await call(`/api/trips/${trip.id}/members`, "PATCH", { memberId, role: nextRole });
  }

  async function addTraveler(e: React.FormEvent) {
    e.preventDefault();
    const payload = travelerMode === "new" ? { displayName: travelerName } : { personId: travelerPersonId };
    if (travelerMode === "new" && travelerName.trim().length < 2) return;
    if (travelerMode === "existing" && !travelerPersonId) return;
    const data = await call(`/api/trips/${trip.id}/travelers`, "POST", payload);
    if (data) {
      setTravelerName("");
      setTravelerPersonId("");
      setMessage("Reiziger toegevoegd");
    }
  }

  async function removeTraveler(travelerId: string) {
    await call(`/api/trips/${trip.id}/travelers?travelerId=${travelerId}`, "DELETE");
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/trips" className="link text-sm">
            ← Reizen
          </Link>
          <h1 className="display mt-2 text-4xl text-ink-950">{trip.title}</h1>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink-400">
            /{trip.slug} · {trip.isArchived ? "gearchiveerd" : trip.isPublic ? "publiek" : "privé"}
          </p>
        </div>
        <Link href={`/travels/${trip.slug}`} className="btn-primary">
          Tijdlijn openen
        </Link>
      </div>

      {message && (
        <p role="status" className="mt-4 max-w-2xl rounded-lg border border-moss/30 bg-moss/5 px-3 py-2 text-sm text-moss">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 max-w-2xl rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
          {error}
        </p>
      )}

      {canManage && (
        <div className="mt-8 max-w-2xl">
          <h2 className="display text-2xl text-ink-950">Omslagfoto</h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-ink-950/10 bg-ink-100">
            {trip.coverKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/trips/${trip.id}/cover/file`} alt={trip.title} className="aspect-[16/9] w-full object-cover" />
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center text-sm text-ink-400">
                Nog geen omslagfoto
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="btn-ghost cursor-pointer text-xs">
              {coverUploading ? "Uploaden…" : trip.coverKey ? "Vervangen" : "Uploaden"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={coverUploading}
                onChange={(e) => uploadCover(e.target.files?.[0] ?? null)}
              />
            </label>
            {trip.coverKey && (
              <button type="button" onClick={removeCover} disabled={coverUploading} className="btn-quiet text-xs text-signal-deep">
                Verwijderen
              </button>
            )}
          </div>
        </div>
      )}

      {canManage && (
        <form onSubmit={saveTrip} className="mt-10 max-w-2xl space-y-5">
          <h2 className="display text-2xl text-ink-950">Reisgegevens</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="s-title" className="label">
                Titel
              </label>
              <input id="s-title" value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-slug" className="label">
                Slug (URL)
              </label>
              <input id="s-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="field" />
              <button
                type="button"
                onClick={() => setSlug(slugify(title))}
                className="mt-1 text-xs text-ink-400 underline-offset-2 hover:text-signal hover:underline"
              >
                Opnieuw afleiden uit titel
              </button>
            </div>
            <div>
              <label htmlFor="s-tz" className="label">
                Tijdzone
              </label>
              <input id="s-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="field" />
            </div>
          </div>

          <div>
            <label htmlFor="s-summary" className="label">
              Samenvatting
            </label>
            <input id="s-summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="s-description" className="label">
              Beschrijving
            </label>
            <textarea id="s-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="s-intro" className="label">
              Inleiding
            </label>
            <textarea id="s-intro" rows={4} value={intro} onChange={(e) => setIntro(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="s-info" className="label">
              Praktische info
            </label>
            <textarea id="s-info" rows={4} value={info} onChange={(e) => setInfo(e.target.value)} className="field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="s-start" className="label">
                Startdatum
              </label>
              <input id="s-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-end" className="label">
                Einddatum
              </label>
              <input id="s-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-countries" className="label">
                Landen (komma-gescheiden)
              </label>
              <input id="s-countries" value={countries} onChange={(e) => setCountries(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-cities" className="label">
                Steden (komma-gescheiden)
              </label>
              <input id="s-cities" value={cities} onChange={(e) => setCities(e.target.value)} className="field" />
            </div>
          </div>
          <div>
            <label htmlFor="s-author" className="label">
              Auteur van de reis
            </label>
            <select id="s-author" value={authorId} onChange={(e) => setAuthorId(e.target.value)} className="field">
              <option value="">Geen auteur</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ink-400">Deze naam verschijnt als maker van de reis.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            Publiek zichtbaar
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} />
            Goedkeuring vereist voor publicatie
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? "Bezig…" : "Opslaan"}
            </button>
            {!trip.isArchived && (
              <button
                type="button"
                disabled={busy}
                onClick={() => call(`/api/trips/${trip.id}`, "DELETE")}
                className="btn-ghost"
              >
                Archiveren
              </button>
            )}
          </div>
        </form>
      )}

      {canManage && (
        <div className="mt-12 max-w-2xl">
          <h2 className="display text-2xl text-ink-950">Reizigers</h2>
          <p className="mt-1 text-sm text-ink-500">
            Wie ging mee op deze reis. Reizigers hebben geen account nodig en kunnen aan momenten gekoppeld worden.
          </p>

          <form onSubmit={addTraveler} className="panel mt-4 space-y-3 p-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTravelerMode("new")}
                aria-pressed={travelerMode === "new"}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  travelerMode === "new"
                    ? "border-signal bg-signal text-white"
                    : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                }`}
              >
                Snel toevoegen
              </button>
              <button
                type="button"
                onClick={() => setTravelerMode("existing")}
                aria-pressed={travelerMode === "existing"}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  travelerMode === "existing"
                    ? "border-signal bg-signal text-white"
                    : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                }`}
              >
                Bestaande persoon
              </button>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {travelerMode === "new" ? (
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="tr-name" className="label">
                    Naam
                  </label>
                  <input
                    id="tr-name"
                    value={travelerName}
                    onChange={(e) => setTravelerName(e.target.value)}
                    placeholder="bv. Marie Janssens"
                    className="field"
                  />
                </div>
              ) : (
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="tr-person" className="label">
                    Persoon
                  </label>
                  <select
                    id="tr-person"
                    value={travelerPersonId}
                    onChange={(e) => setTravelerPersonId(e.target.value)}
                    className="field"
                  >
                    <option value="">—</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button type="submit" disabled={busy} className="btn-primary">
                Toevoegen
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {trip.travelers.map((tr) => (
              <span
                key={tr.id}
                className="inline-flex items-center gap-2 rounded-full border border-ink-950/15 bg-surface px-3 py-1.5 text-sm text-ink-800"
              >
                {tr.person.displayName}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => removeTraveler(tr.id)}
                  aria-label={`Verwijder ${tr.person.displayName}`}
                  className="text-ink-400 transition-colors hover:text-signal-deep"
                >
                  ✕
                </button>
              </span>
            ))}
            {trip.travelers.length === 0 && (
              <p className="py-2 text-sm text-ink-500">Nog geen reizigers.</p>
            )}
          </div>
        </div>
      )}

      {canManage && (
        <div className="mt-12 max-w-2xl">
          <h2 className="display text-2xl text-ink-950">Mensen met toegang</h2>
          <p className="mt-1 text-sm text-ink-500">
            Publishers en beheerders kunnen de tijdlijn op de reispagina bewerken. Je kunt ook iemand toevoegen
            zonder account.
          </p>

          <form onSubmit={addMember} className="panel mt-4 space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["user", "Bestaande gebruiker"],
                  ["person", "Bestaande persoon"],
                  ["new", "Nieuwe persoon"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMemberMode(mode)}
                  aria-pressed={memberMode === mode}
                  className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    memberMode === mode
                      ? "border-signal bg-signal text-white"
                      : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              {memberMode === "user" && (
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="m-user" className="label">
                    Gebruiker
                  </label>
                  <select id="m-user" value={userId} onChange={(e) => setUserId(e.target.value)} className="field">
                    <option value="">—</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {memberMode === "person" && (
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="m-person" className="label">
                    Persoon
                  </label>
                  <select id="m-person" value={personId} onChange={(e) => setPersonId(e.target.value)} className="field">
                    <option value="">—</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {memberMode === "new" && (
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="m-new" className="label">
                    Naam (zonder account)
                  </label>
                  <input
                    id="m-new"
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    placeholder="bv. Marie Janssens"
                    className="field"
                  />
                </div>
              )}
              <div>
                <label htmlFor="m-role" className="label">
                  Rol
                </label>
                <select id="m-role" value={role} onChange={(e) => setRole(e.target.value)} className="field">
                  <option value="PUBLISHER">Publisher</option>
                  <option value="TRIP_ADMIN">Reisbeheerder</option>
                  <option value="TRIP_OWNER">Reiseigenaar</option>
                  <option value="PARTICIPANT">Deelnemer</option>
                </select>
              </div>
              <button type="submit" disabled={busy} className="btn-primary">
                Toevoegen
              </button>
            </div>
          </form>

          <div className="mt-4 space-y-2">
            {trip.members.map((m) => (
              <div key={m.id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-medium text-ink-950">{m.user?.name ?? m.person?.displayName ?? "Onbekend"}</p>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                    {m.user ? m.user.email : "geen account"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={m.role}
                    onChange={(e) => changeRole(m.id, e.target.value)}
                    disabled={busy}
                    aria-label="Rol"
                    className="field w-auto py-1.5 text-xs"
                  >
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => call(`/api/trips/${trip.id}/members?memberId=${m.id}`, "DELETE")}
                    className="btn-quiet px-2.5 py-1.5 text-xs text-signal-deep"
                  >
                    Verwijderen
                  </button>
                </div>
              </div>
            ))}
            {trip.members.length === 0 && (
              <p className="py-6 text-center text-sm text-ink-500">Nog geen leden.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
