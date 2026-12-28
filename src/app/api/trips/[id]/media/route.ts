import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canViewTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { processUpload, MAX_UPLOAD_BYTES } from "@/lib/media";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!(await canViewTrip(user, id))) return jsonError("Niet gevonden", 404);
  const canEdit = await canPublishToTrip(user, id);

  const media = await prisma.media.findMany({
    where: { tripId: id, ...(canEdit ? {} : { status: "PUBLISHED" }) },
    orderBy: [{ takenAt: "desc" }, { createdAt: "desc" }],
    include: { uploader: { select: { name: true } }, day: true, tripLocation: { include: { location: true } } },
  });
  return NextResponse.json({ media });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canPublishToTrip(user, id))) return jsonError("Geen toegang", 403);
    if (!rateLimit(`upload:${user!.id}`, 100, 10 * 60_000).ok) {
      return jsonError("Te veel uploads. Probeer het later opnieuw.", 429);
    }

    const form = await req.formData();
    const files = form.getAll("files").filter((f): f is File => f instanceof File);
    if (files.length === 0) return jsonError("Geen bestanden ontvangen");
    if (files.length > 20) return jsonError("Maximaal 20 bestanden per upload");
    const totalBytes = files.reduce((n, f) => n + f.size, 0);
    if (totalBytes > 500 * 1024 * 1024) return jsonError("Upload is te groot (max 500 MB per keer)");

    const trip = await prisma.trip.findUnique({ where: { id }, select: { requireApproval: true } });
    if (!trip) return jsonError("Reis niet gevonden", 404);

    const created = [];
    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return jsonError(`Bestand ${file.name} is te groot (max ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB)`);
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const processed = await processUpload(buffer, file.name, file.type || "application/octet-stream");

      const media = await prisma.media.create({
        data: {
          tripId: id,
          uploaderId: user!.id,
          kind: processed.kind,
          originalName: file.name,
          storageKey: processed.storageKey,
          thumbKey: processed.thumbKey,
          webKey: processed.webKey,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: file.size,
          width: processed.width,
          height: processed.height,
          takenAt: processed.takenAt,
          latitude: processed.latitude,
          longitude: processed.longitude,
          status: trip.requireApproval ? "DRAFT" : "PUBLISHED",
          publishedAt: trip.requireApproval ? null : new Date(),
        },
      });
      created.push(media);
    }

    await audit("media.upload", { userId: user!.id, entity: "Trip", entityId: id, detail: { count: created.length } });
    return NextResponse.json({ media: created }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
