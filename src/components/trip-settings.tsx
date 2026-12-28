"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { DictKey } from "@/lib/i18n";
import { useLocale } from "./locale-provider";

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

const ROLE_LABELS: Record<string, DictKey> = {
  TRIP_OWNER: "adm.ts.role.owner",
  TRIP_ADMIN: "adm.ts.role.admin",
  PUBLISHER: "adm.ts.role.publisher",
  PARTICIPANT: "adm.ts.role.participant",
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
  isHubOwner,
}: {
  trip: Trip;
  users: Option[];
  people: Option[];
  canManage: boolean;
  isHubOwner?: boolean;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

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
        setError(data.error ?? t("adm.ts.coverFailed"));
      } else {
        setMessage(t("adm.ts.coverUpdated"));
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
    setMessage(t("adm.ts.coverRemoved"));
    router.refresh();
  }

  async function deletePermanently() {
    setDeleting(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/trips/${trip.id}?permanent=1`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? t("adm.ts.deleteFailed"));
        return;
      }
      router.push("/admin/trips");
      router.refresh();
    } finally {
      setDeleting(false);
    }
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
      setError(data.error ?? t("adm.failed"));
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
    if (data) setMessage(t("adm.saved"));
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
      setMessage(t("adm.ts.memberAdded"));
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
      setMessage(t("adm.ts.travelerAdded"));
    }
  }

  async function removeTraveler(travelerId: string) {
    await call(`/api/trips/${trip.id}/travelers?travelerId=${travelerId}`, "DELETE");
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/trips" className="link text-sm">{t("adm.ts.backTrips")}</Link>
          <h1 className="display mt-2 text-4xl text-ink-950">{trip.title}</h1>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink-400">
            /{trip.slug} · {trip.isArchived ? t("adm.status.archived") : trip.isPublic ? t("adm.status.public") : t("adm.status.private")}
          </p>
        </div>
        <Link href={`/travels/${trip.slug}`} className="btn-primary">{t("adm.ts.openTimeline")}</Link>
      </div>

      {message && (
        <p role="status" className="mt-4 max-w-2xl rounded-lg border border-moss/30 bg-moss/5 px-3 py-2 text-sm text-moss">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 max-w-2xl rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {canManage && (
        <div className="mt-8 max-w-2xl">
          <h2 className="display text-2xl text-ink-950">{t("adm.ts.cover")}</h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-ink-950/10 bg-ink-100">
            {trip.coverKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/trips/${trip.id}/cover/file`} alt={trip.title} className="aspect-[16/9] w-full object-cover" />
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center text-sm text-ink-400">{t("adm.ts.noCover")}</div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="btn-ghost cursor-pointer text-xs">
              {coverUploading ? t("adm.ts.uploading") : trip.coverKey ? t("adm.ts.replace") : t("adm.ts.upload")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={coverUploading}
                onChange={(e) => uploadCover(e.target.files?.[0] ?? null)}
              />
            </label>
            {trip.coverKey && (
              <button type="button" onClick={removeCover} disabled={coverUploading} className="btn-quiet text-xs text-signal-deep">{t("adm.delete")}</button>
            )}
          </div>
        </div>
      )}

      {canManage && (
        <form onSubmit={saveTrip} className="mt-10 max-w-2xl space-y-5">
          <h2 className="display text-2xl text-ink-950">{t("adm.ts.details")}</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="s-title" className="label">{t("trip.title")}</label>
              <input id="s-title" value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-slug" className="label">{t("adm.ts.slugUrl")}</label>
              <input id="s-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="field" />
              <button
                type="button"
                onClick={() => setSlug(slugify(title))}
                className="mt-1 text-xs text-ink-400 underline-offset-2 hover:text-signal hover:underline"
              >{t("adm.ts.reslug")}</button>
            </div>
            <div>
              <label htmlFor="s-tz" className="label">{t("adm.ts.timezone")}</label>
              <input id="s-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="field" />
            </div>
          </div>

          <div>
            <label htmlFor="s-summary" className="label">{t("trip.summary")}</label>
            <input id="s-summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="s-description" className="label">{t("adm.ts.description")}</label>
            <textarea id="s-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="s-intro" className="label">{t("trip.introLabel")}</label>
            <textarea id="s-intro" rows={4} value={intro} onChange={(e) => setIntro(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="s-info" className="label">{t("trip.infoLabel")}</label>
            <textarea id="s-info" rows={4} value={info} onChange={(e) => setInfo(e.target.value)} className="field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="s-start" className="label">{t("adm.tripCreate.start")}</label>
              <input id="s-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-end" className="label">{t("adm.tripCreate.end")}</label>
              <input id="s-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-countries" className="label">{t("adm.tripCreate.countries")}</label>
              <input id="s-countries" value={countries} onChange={(e) => setCountries(e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="s-cities" className="label">{t("adm.tripCreate.cities")}</label>
              <input id="s-cities" value={cities} onChange={(e) => setCities(e.target.value)} className="field" />
            </div>
          </div>
          <div>
            <label htmlFor="s-author" className="label">{t("adm.ts.author")}</label>
            <select id="s-author" value={authorId} onChange={(e) => setAuthorId(e.target.value)} className="field">
              <option value="">{t("adm.ts.noAuthor")}</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ink-400">{t("adm.ts.authorHint")}</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />{t("adm.tripCreate.public")}</label>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} />{t("adm.ts.requireApproval")}</label>
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? t("adm.saving") : t("adm.save")}
            </button>
            {!trip.isArchived && (
              <button
                type="button"
                disabled={busy}
                onClick={() => call(`/api/trips/${trip.id}`, "DELETE")}
                className="btn-ghost"
              >{t("adm.ts.archive")}</button>
            )}
          </div>
        </form>
      )}

      {canManage && (
        <div className="mt-12 max-w-2xl">
          <h2 className="display text-2xl text-ink-950">{t("travelers.title")}</h2>
          <p className="mt-1 text-sm text-ink-500">{t("adm.ts.travelersHint")}</p>

          <form onSubmit={addTraveler} className="panel mt-4 space-y-3 p-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTravelerMode("new")}
                aria-pressed={travelerMode === "new"}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  travelerMode === "new"
                    ? "border-signal bg-signal text-[rgb(var(--c-on-signal))]"
                    : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                }`}
              >{t("travelers.quickAdd")}</button>
              <button
                type="button"
                onClick={() => setTravelerMode("existing")}
                aria-pressed={travelerMode === "existing"}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  travelerMode === "existing"
                    ? "border-signal bg-signal text-[rgb(var(--c-on-signal))]"
                    : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                }`}
              >{t("adm.ts.existingPerson")}</button>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {travelerMode === "new" ? (
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="tr-name" className="label">{t("adm.name")}</label>
                  <input
                    id="tr-name"
                    value={travelerName}
                    onChange={(e) => setTravelerName(e.target.value)}
                    placeholder={t("adm.ts.exampleName")}
                    className="field"
                  />
                </div>
              ) : (
                <div className="min-w-[200px] flex-1">
                  <label htmlFor="tr-person" className="label">{t("adm.person")}</label>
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
              <button type="submit" disabled={busy} className="btn-primary">{t("adm.add")}</button>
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
                  aria-label={t("adm.ts.removeAria", { name: tr.person.displayName })}
                  className="text-ink-400 transition-colors hover:text-signal-deep"
                >
                  ✕
                </button>
              </span>
            ))}
            {trip.travelers.length === 0 && (
              <p className="py-2 text-sm text-ink-500">{t("travelers.none")}</p>
            )}
          </div>
        </div>
      )}

      {canManage && (
        <div className="mt-12 max-w-2xl">
          <h2 className="display text-2xl text-ink-950">{t("adm.ts.membersTitle")}</h2>
          <p className="mt-1 text-sm text-ink-500">{t("adm.ts.membersHint")}</p>

          <form onSubmit={addMember} className="panel mt-4 space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["user", t("adm.ts.existingUser")],
                  ["person", t("adm.ts.existingPerson")],
                  ["new", t("adm.ts.newPerson")],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMemberMode(mode)}
                  aria-pressed={memberMode === mode}
                  className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    memberMode === mode
                      ? "border-signal bg-signal text-[rgb(var(--c-on-signal))]"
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
                  <label htmlFor="m-user" className="label">{t("adm.user")}</label>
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
                  <label htmlFor="m-person" className="label">{t("adm.person")}</label>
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
                  <label htmlFor="m-new" className="label">{t("adm.ts.nameNoAccount")}</label>
                  <input
                    id="m-new"
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    placeholder={t("adm.ts.exampleName")}
                    className="field"
                  />
                </div>
              )}
              <div>
                <label htmlFor="m-role" className="label">{t("adm.role")}</label>
                <select id="m-role" value={role} onChange={(e) => setRole(e.target.value)} className="field">
                  <option value="PUBLISHER">{t("adm.ts.role.publisher")}</option>
                  <option value="TRIP_ADMIN">{t("adm.ts.role.admin")}</option>
                  <option value="TRIP_OWNER">{t("adm.ts.role.owner")}</option>
                  <option value="PARTICIPANT">{t("adm.ts.role.participant")}</option>
                </select>
              </div>
              <button type="submit" disabled={busy} className="btn-primary">{t("adm.add")}</button>
            </div>
          </form>

          <div className="mt-4 space-y-2">
            {trip.members.map((m) => (
              <div key={m.id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-medium text-ink-950">{m.user?.name ?? m.person?.displayName ?? t("adm.ts.unknown")}</p>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                    {m.user ? m.user.email : t("adm.ts.noAccount")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={m.role}
                    onChange={(e) => changeRole(m.id, e.target.value)}
                    disabled={busy}
                    aria-label={t("adm.role")}
                    className="field w-auto py-1.5 text-xs"
                  >
                    {Object.entries(ROLE_LABELS).map(([value, labelKey]) => (
                      <option key={value} value={value}>
                        {t(labelKey)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => call(`/api/trips/${trip.id}/members?memberId=${m.id}`, "DELETE")}
                    className="btn-quiet px-2.5 py-1.5 text-xs text-signal-deep"
                  >{t("adm.delete")}</button>
                </div>
              </div>
            ))}
            {trip.members.length === 0 && (
              <p className="py-6 text-center text-sm text-ink-500">{t("adm.ts.noMembers")}</p>
            )}
          </div>
        </div>
      )}

      {isHubOwner && (
        <div className="mt-12 max-w-2xl rounded-2xl border border-signal-deep/30 bg-signal-deep/[0.04] p-5">
          <h2 className="display text-xl text-signal-deep">{t("adm.ts.dangerTitle")}</h2>
          <p className="mt-1 text-sm text-ink-500">{t("adm.ts.dangerHint")}</p>
          {message && <p role="status" className="mt-3 text-sm text-signal-deep">{message}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="btn-quiet mt-4 border border-signal-deep/40 px-3 py-1.5 text-xs text-signal-deep"
            >
              {t("adm.ts.deletePermanent")}
            </button>
          ) : (
            <div className="mt-4 space-y-3">
              <label htmlFor="delete-confirm" className="label">
                {t("adm.ts.deleteConfirmLabel", { slug: trip.slug })}
              </label>
              <input
                id="delete-confirm"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                className="field"
                autoComplete="off"
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={deleting || deleteConfirmText !== trip.slug}
                  onClick={deletePermanently}
                  className="btn-primary bg-signal-deep"
                >
                  {deleting ? t("adm.saving") : t("adm.ts.deletePermanentButton")}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setConfirmDelete(false);
                    setDeleteConfirmText("");
                  }}
                  className="btn-ghost"
                >
                  {t("adm.cancel")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
