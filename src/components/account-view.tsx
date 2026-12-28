"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AvatarUploader } from "./avatar-uploader";
import { useLocale } from "./locale-provider";
import type { DictKey } from "@/lib/i18n";

type AccountUser = {
  id: string;
  name: string;
  email: string;
  avatarKey: string | null;
  globalRole: string;
  createdAt: string;
};

const ROLE_KEYS: Record<string, DictKey> = {
  HUB_OWNER: "account.role.HUB_OWNER",
  HUB_ADMIN: "account.role.HUB_ADMIN",
  USER: "account.role.USER",
};

export function AccountView({ user }: { user: AccountUser }) {
  const router = useRouter();
  const { t, locale } = useLocale();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileBusy(true);
    setProfileMessage(null);
    setProfileError(null);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProfileError(data.error ?? t("account.updateFailed"));
        return;
      }
      setProfileMessage(t("account.saved"));
      router.refresh();
    } finally {
      setProfileBusy(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    if (newPassword.length < 10) {
      setPasswordError(t("account.passwordTooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t("account.passwordMismatch"));
      return;
    }
    setPasswordBusy(true);
    try {
      const res = await fetch("/api/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPasswordError(data.error ?? t("account.passwordFailed"));
        return;
      }
      setPasswordMessage(t("account.passwordChanged"));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      window.setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 1200);
    } finally {
      setPasswordBusy(false);
    }
  }

  return (
    <div className="shell max-w-2xl py-14">
      <span className="chip">{t("account.chip")}</span>
      <h1 className="display mt-4 text-4xl text-ink-950">{t("account.title")}</h1>
      <p className="mt-3 text-sm text-ink-500">{t("account.subtitle")}</p>

      <section className="card mt-8 p-6">
        <h2 className="display text-xl text-ink-950">{t("account.photoTitle")}</h2>
        <p className="mt-1 text-sm text-ink-500">{t("account.photoHint")}</p>
        <div className="mt-5">
          <AvatarUploader userId={user.id} name={user.name} hasAvatar={!!user.avatarKey} size={72} />
        </div>
      </section>

      <section className="card mt-4 p-6">
        <h2 className="display text-xl text-ink-950">{t("account.detailsTitle")}</h2>
        <form onSubmit={saveProfile} className="mt-4 space-y-4">
          <div>
            <label htmlFor="account-name" className="label">{t("account.name")}</label>
            <input
              id="account-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={120}
              className="field"
              autoComplete="name"
            />
          </div>
          <div>
            <label htmlFor="account-email" className="label">{t("account.email")}</label>
            <input
              id="account-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="field"
              autoComplete="email"
            />
          </div>
          {profileMessage && <p role="status" className="text-sm text-signal-deep">{profileMessage}</p>}
          {profileError && <p role="alert" className="text-sm text-danger">{profileError}</p>}
          <button type="submit" disabled={profileBusy} className="btn-primary">
            {profileBusy ? t("adm.saving") : t("account.save")}
          </button>
        </form>

        <dl className="mt-6 divide-y divide-ink-950/10 text-sm">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-ink-500">{t("account.role")}</dt>
            <dd className="text-ink-950">{t(ROLE_KEYS[user.globalRole] ?? "account.role.USER")}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-ink-500">{t("account.since")}</dt>
            <dd className="text-ink-950">
              {new Date(user.createdAt).toLocaleDateString(locale === "nl" ? "nl-BE" : "en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </dd>
          </div>
        </dl>
      </section>

      <section className="card mt-4 p-6">
        <h2 className="display text-xl text-ink-950">{t("account.passwordTitle")}</h2>
        <p className="mt-1 text-sm text-ink-500">{t("account.passwordHint")}</p>
        <form onSubmit={changePassword} className="mt-4 space-y-4">
          <div>
            <label htmlFor="account-current-password" className="label">{t("account.currentPassword")}</label>
            <input
              id="account-current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="field"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label htmlFor="account-new-password" className="label">{t("account.newPassword")}</label>
            <input
              id="account-new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={10}
              className="field"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="account-confirm-password" className="label">{t("account.confirmPassword")}</label>
            <input
              id="account-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={10}
              className="field"
              autoComplete="new-password"
            />
          </div>
          {passwordMessage && <p role="status" className="text-sm text-signal-deep">{passwordMessage}</p>}
          {passwordError && <p role="alert" className="text-sm text-danger">{passwordError}</p>}
          <button type="submit" disabled={passwordBusy} className="btn-primary">
            {passwordBusy ? t("adm.saving") : t("account.changePassword")}
          </button>
        </form>
      </section>
    </div>
  );
}
