"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./locale-provider";

type Media = {
  id: string;
  originalName: string;
  title: string | null;
  kind: string;
  trip: { title: string; slug: string };
  uploader: { name: string } | null;
};

type Entry = {
  id: string;
  title: string;
  body: string;
  trip: { title: string; slug: string };
  author: { name: string } | null;
};

type Revision = {
  id: string;
  entityType: string;
  entityId: string;
  snapshot: Record<string, unknown>;
  author: { name: string } | null;
  createdAt: string;
};

type Event = {
  id: string;
  title: string;
  body: string | null;
  occurredAt: string | null;
  trip: { title: string; slug: string };
  author: { name: string } | null;
};

export function ReviewQueue({
  media,
  entries,
  revisions,
  events,
}: {
  media: Media[];
  entries: Entry[];
  revisions: Revision[];
  events: Event[];
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});

  async function decide(kind: "media" | "journal", id: string, decision: "approve" | "reject") {
    setBusy(id);
    await fetch(`/api/${kind}/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note: note[id] || undefined }),
    });
    setBusy(null);
    router.refresh();
  }

  async function decideRevision(id: string, decision: "approve" | "reject") {
    setBusy(id);
    await fetch(`/api/revisions/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note: note[id] || undefined }),
    });
    setBusy(null);
    router.refresh();
  }

  async function decideEvent(id: string, decision: "approve" | "reject") {
    setBusy(id);
    await fetch(`/api/events/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note: note[id] || undefined }),
    });
    setBusy(null);
    router.refresh();
  }

  if (media.length === 0 && entries.length === 0 && revisions.length === 0 && events.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-dashed rule px-6 py-16 text-center">
        <p className="display text-xl text-ink-700">{t("adm.review.emptyTitle")}</p>
        <p className="mt-2 text-sm text-ink-500">{t("adm.review.emptyBody")}</p>
      </div>
    );
  }

  return (
    <div className="mt-10 space-y-10">
      {events.length > 0 && (
        <section>
          <h2 className="display text-2xl text-ink-950">{t("adm.review.events")} ({events.length})</h2>
          <div className="mt-4 space-y-4">
            {events.map((e) => (
              <div key={e.id} className="card p-5">
                <p className="display text-xl text-ink-950">{e.title}</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  {e.trip.title} {e.author ? `· ${e.author.name}` : ""}
                </p>
                {e.body && <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-ink-600">{e.body}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <input
                    placeholder={t("adm.feedback")}
                    value={note[e.id] ?? ""}
                    onChange={(ev) => setNote((p) => ({ ...p, [e.id]: ev.target.value }))}
                    className="field max-w-xs text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy === e.id}
                    onClick={() => decideEvent(e.id, "approve")}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    Goedkeuren
                  </button>
                  <button
                    type="button"
                    disabled={busy === e.id}
                    onClick={() => decideEvent(e.id, "reject")}
                    className="btn-ghost px-3 py-1.5 text-xs"
                  >
                    Afwijzen
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {media.length > 0 && (
        <section>
          <h2 className="display text-2xl text-ink-950">Media ({media.length})</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {media.map((m) => (
              <div key={m.id} className="card overflow-hidden">
                <div className="aspect-[4/3] bg-ink-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/media/${m.id}/file?v=thumb`} alt={m.title ?? m.originalName} className="h-full w-full object-cover" />
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <p className="truncate text-sm font-medium text-ink-950">{m.title ?? m.originalName}</p>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                      {m.trip.title} {m.uploader ? `· ${m.uploader.name}` : ""}
                    </p>
                  </div>
                  <input
                    placeholder={t("adm.feedback")}
                    value={note[m.id] ?? ""}
                    onChange={(e) => setNote((p) => ({ ...p, [m.id]: e.target.value }))}
                    className="field text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy === m.id}
                      onClick={() => decide("media", m.id, "approve")}
                      className="btn-primary flex-1 px-2 py-1.5 text-xs"
                    >
                      Goedkeuren
                    </button>
                    <button
                      type="button"
                      disabled={busy === m.id}
                      onClick={() => decide("media", m.id, "reject")}
                      className="btn-ghost flex-1 px-2 py-1.5 text-xs"
                    >
                      Afwijzen
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {revisions.length > 0 && (
        <section>
          <h2 className="display text-2xl text-ink-950">{t("adm.review.revisions")} ({revisions.length})</h2>
          <p className="mt-1 text-sm text-ink-500">{t("adm.review.revisionsHint")}</p>
          <div className="mt-4 space-y-4">
            {revisions.map((r) => (
              <div key={r.id} className="card p-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  {r.entityType} · {r.entityId.slice(0, 8)} {r.author ? `· ${r.author.name}` : ""}
                </p>
                <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-ink-50 p-3 text-xs text-ink-700">
                  {JSON.stringify(r.snapshot, null, 2)}
                </pre>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <input
                    placeholder={t("adm.feedback")}
                    value={note[r.id] ?? ""}
                    onChange={(ev) => setNote((p) => ({ ...p, [r.id]: ev.target.value }))}
                    className="field max-w-xs text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy === r.id}
                    onClick={() => decideRevision(r.id, "approve")}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    Goedkeuren
                  </button>
                  <button
                    type="button"
                    disabled={busy === r.id}
                    onClick={() => decideRevision(r.id, "reject")}
                    className="btn-ghost px-3 py-1.5 text-xs"
                  >
                    Afwijzen
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {entries.length > 0 && (
        <section>
          <h2 className="display text-2xl text-ink-950">{t("adm.review.entries")} ({entries.length})</h2>
          <div className="mt-4 space-y-4">
            {entries.map((e) => (
              <div key={e.id} className="card p-5">
                <p className="display text-xl text-ink-950">{e.title}</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  {e.trip.title} {e.author ? `· ${e.author.name}` : ""}
                </p>
                <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-ink-600">{e.body}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <input
                    placeholder={t("adm.feedback")}
                    value={note[e.id] ?? ""}
                    onChange={(ev) => setNote((p) => ({ ...p, [e.id]: ev.target.value }))}
                    className="field max-w-xs text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy === e.id}
                    onClick={() => decide("journal", e.id, "approve")}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    Goedkeuren
                  </button>
                  <button
                    type="button"
                    disabled={busy === e.id}
                    onClick={() => decide("journal", e.id, "reject")}
                    className="btn-ghost px-3 py-1.5 text-xs"
                  >
                    Afwijzen
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
