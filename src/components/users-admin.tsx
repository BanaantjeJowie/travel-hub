"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "./locale-provider";

type PersonOption = { id: string; displayName: string; slug: string };

type User = {
  id: string;
  email: string;
  name: string;
  globalRole: string;
  isActive: boolean;
  createdAt: string;
  person: { id: string; slug: string; displayName: string } | null;
  _count: { memberships: number };
};

export function UsersAdmin({
  users,
  people,
  canEdit,
  currentUserId,
}: {
  users: User[];
  people: PersonOption[];
  canEdit: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [globalRole, setGlobalRole] = useState("USER");
  const [isActive, setIsActive] = useState(true);
  const [password, setPassword] = useState("");
  const [personId, setPersonId] = useState("");

  function startEdit(u: User) {
    setEditing(u.id);
    setError(null);
    setName(u.name);
    setEmail(u.email);
    setGlobalRole(u.globalRole);
    setIsActive(u.isActive);
    setPassword("");
    setPersonId(u.person?.id ?? "");
  }

  async function save(id: string) {
    setBusy(id);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: id,
        name,
        email,
        globalRole,
        isActive,
        personId: personId || null,
        ...(password ? { password } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? t("adm.saveFailed"));
      return;
    }
    setEditing(null);
    router.refresh();
  }

  async function toggleActive(u: User) {
    setBusy(u.id);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: u.id, isActive: !u.isActive }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? t("adm.updateFailed"));
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-8 space-y-2">
      {error && (
        <p role="alert" className="rounded-lg border border-signal/30 bg-signal/5 px-3 py-2 text-sm text-signal-deep">
          {error}
        </p>
      )}
      {users.map((u) => {
        const isEditing = editing === u.id;
        const isSelf = u.id === currentUserId;
        return (
          <div key={u.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-moss/15 text-sm font-semibold text-moss">
                  {u.name.slice(0, 1)}
                </span>
                <div>
                  <p className="font-medium text-ink-950">
                    {u.name}
                    {isSelf && <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-ink-400">{t("adm.you")}</span>}
                  </p>
                  <p className="text-xs text-ink-500">{u.email}</p>
                  {u.person && (
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-400">
                      {t("adm.profile")}: {u.person.displayName}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
                  {u._count.memberships} {t("adm.users.trips")}
                </span>
                {canEdit ? (
                  <>
                    <span className="status bg-ink-100 text-ink-600">{u.globalRole.toLowerCase().replace("_", " ")}</span>
                    <button
                      type="button"
                      disabled={busy === u.id}
                      onClick={() => (isEditing ? setEditing(null) : startEdit(u))}
                      className="btn-ghost px-2.5 py-1.5 text-xs"
                    >
                      {isEditing ? t("adm.close") : t("adm.edit")}
                    </button>
                    <button
                      type="button"
                      disabled={busy === u.id || isSelf}
                      onClick={() => toggleActive(u)}
                      className="btn-ghost px-2.5 py-1.5 text-xs"
                    >
                      {u.isActive ? t("adm.users.active") : t("adm.users.inactive")}
                    </button>
                  </>
                ) : (
                  <span className="status bg-ink-100 text-ink-600">{u.globalRole.toLowerCase().replace("_", " ")}</span>
                )}
              </div>
            </div>

            {isEditing && canEdit && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save(u.id);
                }}
                className="mt-4 grid gap-4 border-t rule pt-4 sm:grid-cols-2"
              >
                <div>
                  <label htmlFor={`name-${u.id}`} className="label">
                    {t("adm.name")}
                  </label>
                  <input
                    id={`name-${u.id}`}
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor={`email-${u.id}`} className="label">
                    {t("adm.emailShort")}
                  </label>
                  <input
                    id={`email-${u.id}`}
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor={`role-${u.id}`} className="label">
                    {t("adm.role")}
                  </label>
                  <select
                    id={`role-${u.id}`}
                    value={globalRole}
                    disabled={isSelf}
                    onChange={(e) => setGlobalRole(e.target.value)}
                    className="field"
                  >
                    <option value="USER">{t("adm.users.roleUser")}</option>
                    <option value="HUB_ADMIN">Hub Admin</option>
                    <option value="HUB_OWNER">Hub Owner</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`person-${u.id}`} className="label">
                    {t("adm.users.editProfile")}
                  </label>
                  <select
                    id={`person-${u.id}`}
                    value={personId}
                    onChange={(e) => setPersonId(e.target.value)}
                    className="field"
                  >
                    <option value="">{t("adm.users.noProfile")}</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName} (/{p.slug})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`password-${u.id}`} className="label">
                    {t("adm.users.newPassword")}
                  </label>
                  <input
                    id={`password-${u.id}`}
                    type="password"
                    minLength={10}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("adm.users.passwordPlaceholder")}
                    className="field"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm text-ink-700">
                    <input
                      type="checkbox"
                      checked={isActive}
                      disabled={isSelf}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 accent-[rgb(var(--c-signal))]"
                    />
                    {t("adm.users.accountActive")}
                  </label>
                </div>
                <div className="flex items-center gap-3 sm:col-span-2">
                  <button type="submit" disabled={busy === u.id} className="btn-primary px-4 py-2 text-xs">
                    {busy === u.id ? t("adm.saving") : t("adm.save")}
                  </button>
                  <button type="button" onClick={() => setEditing(null)} className="btn-quiet px-3 py-2 text-xs">
                    {t("adm.cancel")}
                  </button>
                </div>
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
}
