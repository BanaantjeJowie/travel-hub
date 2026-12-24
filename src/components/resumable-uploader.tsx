"use client";

import { useRef, useState } from "react";

const CHUNK_SIZE = 4 * 1024 * 1024;

function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function ResumableUploader({ tripId, onDone }: { tripId: string; onDone?: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function uploadFile(file: File) {
    const uploadId = randomId();
    const total = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));

    for (let i = 0; i < total; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const chunk = file.slice(start, end);

      const form = new FormData();
      form.append("uploadId", uploadId);
      form.append("tripId", tripId);
      form.append("index", String(i));
      form.append("total", String(total));
      form.append("chunk", chunk, file.name);

      let attempt = 0;
      let ok = false;
      while (attempt < 3 && !ok) {
        const res = await fetch("/api/upload/chunk", { method: "POST", body: form });
        ok = res.ok;
        if (!ok) {
          attempt += 1;
          await new Promise((r) => setTimeout(r, 800 * attempt));
        }
      }
      if (!ok) throw new Error(`Chunk ${i + 1}/${total} mislukt`);

      setPercent(Math.round(((i + 1) / total) * 100));
    }

    const res = await fetch("/api/upload/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uploadId, tripId, filename: file.name, mime: file.type, total }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? "Afronden mislukt");
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      let done = 0;
      for (const file of Array.from(files)) {
        setStatus(`Bestand ${done + 1} van ${files.length}: ${file.name}`);
        setPercent(0);
        await uploadFile(file);
        done += 1;
      }
      setStatus("Upload voltooid");
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload mislukt");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="btn-ghost">
          {busy ? "Uploaden…" : "Hervatbare upload (grote bestanden)"}
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/mp4,video/quicktime"
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
        {status && <span className="text-xs text-ink-500">{status}</span>}
      </div>
      {busy && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-signal transition-[width] duration-200" style={{ width: `${percent}%` }} />
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-signal-deep">
          {error}
        </p>
      )}
    </div>
  );
}
