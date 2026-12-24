import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.env.MEDIA_ROOT || path.join(process.cwd(), "storage");

export function mediaRoot(): string {
  return ROOT;
}

export function safeKey(key: string): string {
  const normalized = path.posix.normalize(key).replace(/^\/+/, "");
  if (normalized.includes("..") || normalized.startsWith("/")) {
    throw new Error("Ongeldige opslagsleutel");
  }
  return normalized;
}

export function resolveKey(key: string): string {
  const full = path.join(ROOT, safeKey(key));
  const rootResolved = path.resolve(ROOT);
  if (!path.resolve(full).startsWith(rootResolved)) {
    throw new Error("Ongeldige opslagsleutel");
  }
  return full;
}

export async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

export async function writeFile(key: string, data: Buffer | Uint8Array): Promise<void> {
  const full = resolveKey(key);
  await ensureDir(path.dirname(full));
  await fs.writeFile(full, data);
}

export async function readFile(key: string): Promise<Buffer> {
  return fs.readFile(resolveKey(key));
}

export async function fileExists(key: string): Promise<boolean> {
  try {
    await fs.access(resolveKey(key));
    return true;
  } catch {
    return false;
  }
}

export async function removeFile(key: string): Promise<void> {
  try {
    await fs.unlink(resolveKey(key));
  } catch {
    /* ignore */
  }
}

export function newKey(prefix: string, ext: string): string {
  const id = crypto.randomBytes(12).toString("hex");
  const cleanExt = ext.replace(/[^a-z0-9.]/gi, "").toLowerCase() || "bin";
  return `${prefix}/${new Date().toISOString().slice(0, 7)}/${id}.${cleanExt}`;
}

export function extFromName(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx + 1) : "";
}
