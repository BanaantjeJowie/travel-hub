"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./locale-provider";
import type { PersonLite } from "@/lib/types";

export function TravelersPanel({
  tripId,
  travelers,
  allPeople,
  canEdit,
}: {
  tripId: string;
  travelers: { id: string; person: PersonLite }[];
  allPeople: PersonLite[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [newName, setNewName] = useState("");
  const [personId, setPersonId] = useState("");

  const onTrip = new Set(travelers.map((tr) => tr.person.id));
  const candidates = allPeople.filter((p) => !onTrip.has(p.id));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = mode === "new" ? { displayName: newName } : { personId };
    if (mode === "new" && newName.trim().length < 2) return;
    if (mode === "existing" && !personId) return;

    setBusy(true);
    const res = await fetch(`/api/trips/${tripId}/travelers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? t("trip.actionFailed"));
      return;
    }
    setNewName("");
    setPersonId("");
    router.refresh();
  }

  async function remove(travelerId: string) {
    setBusy(true);
    await fetch(`/api/trips/${tripId}/travelers?travelerId=${travelerId}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  if (travelers.length === 0 && !canEdit) return null;

  return (
    <section className="border-b rule">
      <div className="shell py-10 sm:py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="display text-2xl text-ink-950 sm:text-3xl">{t("travelers.title")}</h2>
            <p className="mt-1 text-sm text-ink-500">{t("travelers.subtitle")}</p>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-400">{travelers.length}</span>
        </div>

        {travelers.length === 0 ? (
          <p className="mt-6 text-sm text-ink-500">{t("travelers.none")}</p>
        ) : (
          <ul className="mt-6 flex flex-wrap gap-2">
            {travelers.map((tr) => (
              <li
                key={tr.id}
                className="inline-flex items-center gap-2 rounded-full border border-ink-950/15 bg-surface py-1 pl-1 pr-3"
              >
                {tr.person.avatarKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/people/${tr.person.id}/avatar/file`}
                    alt={tr.person.displayName}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-signal/15 text-xs font-semibold text-signal">
                    {tr.person.displayName.slice(0, 1)}
                  </span>
                )}
                <span className="text-sm text-ink-800">{tr.person.displayName}</span>
                {canEdit && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(tr.id)}
                    aria-label={`${t("travelers.remove")} ${tr.person.displayName}`}
                    className="text-ink-400 transition-colors hover:text-signal-deep"
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {canEdit && (
          <form onSubmit={add} className="panel mt-6 max-w-2xl space-y-3 p-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMode("new")}
                aria-pressed={mode === "new"}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  mode === "new"
                    ? "border-signal bg-signal text-white"
                    : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                }`}
              >
                {t("travelers.quickAdd")}
              </button>
              <button
                type="button"
                onClick={() => setMode("existing")}
                aria-pressed={mode === "existing"}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  mode === "existing"
                    ? "border-signal bg-signal text-white"
                    : "border-ink-950/20 text-ink-700 hover:border-ink-950/45"
                }`}
              >
                {t("travelers.existing")}
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              {mode === "new" ? (
                <div className="min-w-[180px] flex-1">
                  <label htmlFor="tr-new" className="label">
                    {t("travelers.quickAdd")}
                  </label>
                  <input
                    id="tr-new"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={t("travelers.quickAddPlaceholder")}
                    className="field"
                  />
                </div>
              ) : (
                <div className="min-w-[180px] flex-1">
                  <label htmlFor="tr-existing" className="label">
                    {t("travelers.existing")}
                  </label>
                  <select
                    id="tr-existing"
                    value={personId}
                    onChange={(e) => setPersonId(e.target.value)}
                    className="field"
                  >
                    <option value="">—</option>
                    {candidates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button type="submit" disabled={busy} className="btn-primary">
                {t("travelers.add")}
              </button>
            </div>

            {error && (
              <p role="alert" className="text-xs text-signal-deep">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
