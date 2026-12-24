"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Person = {
  id: string;
  slug: string;
  displayName: string;
  bio: string | null;
  isPublic: boolean;
  _count: { tripMembers: number; travelerTrips: number };
};

export function PeopleAdmin({ people, canManage }: { people: Person[]; canManage: boolean }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [slug, setSlug] = useState("");
  const [bio, setBio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editPublic, setEditPublic] = useState(true);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/people", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, slug, bio: bio || null, isPublic: true }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Aanmaken mislukt");
      return;
    }
    setDisplayName("");
    setSlug("");
    setBio("");
    router.refresh();
  }

  function startEdit(p: Person) {
    setEditing(p.id);
    setError(null);
    setEditName(p.displayName);
    setEditSlug(p.slug);
    setEditBio(p.bio ?? "");
    setEditPublic(p.isPublic);
  }

  async function save(id: string) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/people/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: editName, slug: editSlug, bio: editBio || null, isPublic: editPublic }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Opslaan mislukt");
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(true);
    await fetch(`/api/people/${id}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="mt-8 space-y-8">
      {error && (
        <p role="alert" className="rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
          {error}
        </p>
      )}
      {canManage && (
        <form onSubmit={create} className="panel max-w-2xl space-y-4 p-6">
          <h2 className="display text-xl text-ink-950">Nieuwe persoon</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-name" className="label">
                Naam
              </label>
              <input
                id="p-name"
                required
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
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
              <label htmlFor="p-slug" className="label">
                Slug
              </label>
              <input id="p-slug" required value={slug} onChange={(e) => setSlug(e.target.value)} className="field" />
            </div>
          </div>
          <div>
            <label htmlFor="p-bio" className="label">
              Bio
            </label>
            <textarea id="p-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="field" />
          </div>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? "Bezig…" : "Persoon aanmaken"}
          </button>
        </form>
      )}

      <div className="space-y-2">
        {people.map((p) => {
          const isEditing = editing === p.id;
          return (
            <div key={p.id} className="card p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-signal/15 text-sm font-semibold text-signal">
                    {p.displayName.slice(0, 1)}
                  </span>
                  <div>
                    <p className="font-medium text-ink-950">{p.displayName}</p>
                    <p className="font-mono text-[11px] text-ink-400">
                      /{p.slug} · {p._count.travelerTrips} reizen · {p.isPublic ? "publiek" : "verborgen"}
                    </p>
                  </div>
                </div>
                {canManage && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => (isEditing ? setEditing(null) : startEdit(p))}
                      className="btn-ghost px-2.5 py-1.5 text-xs"
                    >
                      {isEditing ? "Sluiten" : "Bewerken"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(p.id)}
                      className="btn-quiet px-2.5 py-1.5 text-xs text-signal-deep"
                    >
                      Verwijderen
                    </button>
                  </div>
                )}
              </div>
              {isEditing && canManage && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(p.id);
                  }}
                  className="mt-4 grid gap-4 border-t rule pt-4 sm:grid-cols-2"
                >
                  <div>
                    <label htmlFor={`pn-${p.id}`} className="label">
                      Naam
                    </label>
                    <input
                      id={`pn-${p.id}`}
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor={`ps-${p.id}`} className="label">
                      Slug
                    </label>
                    <input
                      id={`ps-${p.id}`}
                      required
                      value={editSlug}
                      onChange={(e) => setEditSlug(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor={`pb-${p.id}`} className="label">
                      Bio
                    </label>
                    <textarea
                      id={`pb-${p.id}`}
                      rows={3}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id={`pp-${p.id}`}
                      type="checkbox"
                      checked={editPublic}
                      onChange={(e) => setEditPublic(e.target.checked)}
                      className="h-4 w-4 accent-[rgb(var(--c-signal))]"
                    />
                    <label htmlFor={`pp-${p.id}`} className="text-sm text-ink-700">
                      Publiek profiel
                    </label>
                  </div>
                  <div className="flex items-center gap-3 sm:col-span-2">
                    <button type="submit" disabled={busy} className="btn-primary px-4 py-2 text-xs">
                      {busy ? "Bezig…" : "Opslaan"}
                    </button>
                    <button type="button" onClick={() => setEditing(null)} className="btn-quiet px-3 py-2 text-xs">
                      Annuleren
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
        {people.length === 0 && (
          <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
            Nog geen personen.
          </div>
        )}
      </div>
    </div>
  );
}
