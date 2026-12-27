"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./avatar";
import { useLocale } from "./locale-provider";

export function AvatarUploader({
  userId,
  name,
  hasAvatar,
  size = 64,
}: {
  userId: string;
  name: string;
  hasAvatar: boolean;
  size?: number;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/me/avatar", { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? t("avatar.uploadFailed"));
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    await fetch("/api/me/avatar", { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar userId={userId} name={name} hasAvatar={hasAvatar} size={size} />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="btn-ghost px-3 py-1.5 text-xs"
          >
            {busy ? t("adm.saving") : hasAvatar ? t("avatar.replace") : t("avatar.add")}
          </button>
          {hasAvatar && (
            <button type="button" disabled={busy} onClick={remove} className="btn-quiet px-2.5 py-1.5 text-xs text-signal-deep">
              {t("adm.delete")}
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => upload(e.target.files?.[0] ?? null)}
        />
        {error && (
          <p role="alert" className="mt-1 text-xs text-signal-deep">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
