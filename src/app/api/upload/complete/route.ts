import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { mediaRoot } from "@/lib/storage";
import { processUpload, MAX_UPLOAD_BYTES } from "@/lib/media";
import { audit } from "@/lib/audit";

const TMP = () => path.join(mediaRoot(), ".uploads");

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);

    const body = (await req.json()) as {
      uploadId?: string;
      tripId?: string;
      filename?: string;
      mime?: string;
      total?: number;
    };
    const { uploadId, tripId, filename, mime, total } = body;
    if (!uploadId || !/^[a-f0-9]{16,64}$/i.test(uploadId)) return jsonError("Ongeldige uploadId");
    if (!tripId || !filename || !mime || !total) return jsonError("Onvolledige uploadgegevens");
    if (!(await canPublishToTrip(user, tripId))) return jsonError("Geen toegang", 403);

    const dir = path.join(TMP(), uploadId);
    const parts: Buffer[] = [];
    let size = 0;
    for (let i = 0; i < total; i++) {
      const p = path.join(dir, `${String(i).padStart(6, "0")}.part`);
      const buf = await fs.readFile(p);
      size += buf.length;
      if (size > MAX_UPLOAD_BYTES) return jsonError("Bestand is te groot");
      parts.push(buf);
    }
    const buffer = Buffer.concat(parts);

    const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { requireApproval: true } });
    if (!trip) return jsonError("Reis niet gevonden", 404);

    const processed = await processUpload(buffer, filename, mime);
    const media = await prisma.media.create({
      data: {
        tripId,
        uploaderId: user.id,
        kind: processed.kind,
        originalName: filename,
        storageKey: processed.storageKey,
        thumbKey: processed.thumbKey,
        webKey: processed.webKey,
        mimeType: mime,
        sizeBytes: size,
        width: processed.width,
        height: processed.height,
        takenAt: processed.takenAt,
        latitude: processed.latitude,
        longitude: processed.longitude,
        status: trip.requireApproval ? "DRAFT" : "PUBLISHED",
        publishedAt: trip.requireApproval ? null : new Date(),
      },
    });

    await fs.rm(dir, { recursive: true, force: true });
    await audit("media.upload.resumable", { userId: user.id, entity: "Media", entityId: media.id });
    return NextResponse.json({ media }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
