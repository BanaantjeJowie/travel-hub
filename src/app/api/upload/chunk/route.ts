import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getSessionUser, canPublishToTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { mediaRoot } from "@/lib/storage";

const TMP = () => path.join(mediaRoot(), ".uploads");

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);

    const form = await req.formData();
    const uploadId = String(form.get("uploadId") ?? "");
    const tripId = String(form.get("tripId") ?? "");
    const index = Number(form.get("index") ?? -1);
    const total = Number(form.get("total") ?? 0);
    const file = form.get("chunk");

    if (!/^[a-f0-9]{16,64}$/i.test(uploadId)) return jsonError("Ongeldige uploadId");
    if (!(file instanceof File)) return jsonError("Chunk ontbreekt");
    if (!Number.isInteger(index) || index < 0 || !Number.isInteger(total) || total < 1 || index >= total) {
      return jsonError("Ongeldige chunk-index");
    }
    if (!(await canPublishToTrip(user, tripId))) return jsonError("Geen toegang", 403);

    const dir = path.join(TMP(), uploadId);
    await fs.mkdir(dir, { recursive: true });
    const chunkPath = path.join(dir, `${String(index).padStart(6, "0")}.part`);
    await fs.writeFile(chunkPath, Buffer.from(await file.arrayBuffer()));

    return NextResponse.json({ ok: true, index, total });
  } catch (err) {
    return handleError(err);
  }
}
