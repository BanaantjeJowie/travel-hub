"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./locale-provider";

type Invite = {
  id: string;
  email: string;
  token: string;
  role: string;
  status: string;
  expiresAt: string;
  trip: { title: string } | null;
  sentBy: { name: string } | null;
};

export function InvitesAdmin({
  invites,
  trips,
}: {
  invites: Invite[];
  trips: { id: string; title: string }[];
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [tripId, setTripId] = useState("");
  const [role, setRole] = useState("PARTICIPANT");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, tripId: tripId || null, role }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? t("adm.invites.failed"));
      return;
    }
    setEmail("");
    router.refresh();
  }

  async function revoke(id: string) {
    setBusy(true);
    await fetch(`/api/invites/${id}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/invite?token=${token}`;
    navigator.clipboard?.writeText(url);
    setCopied(token);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="mt-8 space-y-8">
      <form onSubmit={create} className="panel flex flex-wrap items-end gap-3 p-5">
        <div>
          <label htmlFor="i-email" className="label">
            {t("adm.email")}
          </label>
          <input id="i-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="i-trip" className="label">
            {t("adm.invites.trip")}
          </label>
          <select id="i-trip" value={tripId} onChange={(e) => setTripId(e.target.value)} className="field">
            <option value="">{t("adm.invites.globalInvite")}</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="i-role" className="label">
            {t("adm.role")}
          </label>
          <select id="i-role" value={role} onChange={(e) => setRole(e.target.value)} className="field">
            <option value="PARTICIPANT">{t("adm.invites.participant")}</option>
            <option value="PUBLISHER">{t("adm.invites.publisher")}</option>
            <option value="TRIP_ADMIN">{t("adm.invites.tripAdmin")}</option>
            <option value="TRIP_OWNER">{t("adm.invites.tripOwner")}</option>
          </select>
        </div>
        <button type="submit" disabled={busy} className="btn-primary">
          {t("adm.invites.invite")}
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
          {error}
        </p>
      )}

      <div className="space-y-2">
        {invites.map((i) => (
          <div key={i.id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium text-ink-950">{i.email}</p>
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                {i.trip?.title ?? t("adm.invites.global")} · {i.role.toLowerCase().replace("_", " ")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="status bg-ink-100 text-ink-600">{i.status.toLowerCase()}</span>
              {i.status === "PENDING" && (
                <>
                  <button type="button" onClick={() => copyLink(i.token)} className="btn-ghost px-2.5 py-1.5 text-xs">
                    {copied === i.token ? t("adm.invites.copied") : t("adm.invites.copyLink")}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => revoke(i.id)}
                    className="btn-quiet px-2.5 py-1.5 text-xs text-signal-deep"
                  >
                    {t("adm.invites.revoke")}
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {invites.length === 0 && (
          <div className="rounded-2xl border border-dashed rule px-6 py-12 text-center text-sm text-ink-500">
            {t("adm.invites.empty")}
          </div>
        )}
      </div>
    </div>
  );
}
