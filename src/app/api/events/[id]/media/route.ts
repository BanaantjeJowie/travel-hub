import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { processUpload, MAX_UPLOAD_BYTES } from "@/lib/media";
import { audit } from "@/lib/audit";
import { reverseGeocode } from "@/lib/geocode";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const event = await prisma.timelineEvent.findUnique({ where: { id }, include: { trip: true } });
    if (!event) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, event.tripId))) return jsonError("Geen toegang", 403);
    if (!rateLimit(`upload:${user!.id}`, 100, 10 * 60_000).ok) {
      return jsonError("Te veel uploads. Probeer het later opnieuw.", 429);
    }

    const form = await req.formData();
    const files = form.getAll("files").filter((f): f is File => f instanceof File);
    if (files.length === 0) return jsonError("Geen bestanden ontvangen");
    if (files.length > 20) return jsonError("Maximaal 20 bestanden per upload");
    const totalBytes = files.reduce((n, f) => n + f.size, 0);
    if (totalBytes > 500 * 1024 * 1024) return jsonError("Upload is te groot (max 500 MB per keer)");

    const created = [];
    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return jsonError(`Bestand ${file.name} is te groot (max ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB)`);
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const processed = await processUpload(buffer, file.name, file.type || "application/octet-stream");

      const media = await prisma.media.create({
        data: {
          tripId: event.tripId,
          eventId: event.id,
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
          status: event.status === "PUBLISHED" ? "PUBLISHED" : event.trip.requireApproval ? "DRAFT" : "PUBLISHED",
          publishedAt: event.status === "PUBLISHED" || !event.trip.requireApproval ? new Date() : null,
        },
      });
      created.push(media);
    }

    // Vul ontbrekende datum/locatie van het moment automatisch aan vanuit de EXIF van de eerste foto.
    const withMeta = created.find((m) => m.takenAt || (m.latitude !== null && m.longitude !== null));
    if (withMeta) {
      const patch: {
        occurredAt?: Date;
        latitude?: number;
        longitude?: number;
        locationName?: string;
      } = {};
      if (!event.occurredAt && withMeta.takenAt) patch.occurredAt = withMeta.takenAt;
      if (event.latitude === null && event.longitude === null && withMeta.latitude !== null && withMeta.longitude !== null) {
        patch.latitude = withMeta.latitude;
        patch.longitude = withMeta.longitude;
        if (!event.locationName) {
          const name = await reverseGeocode(withMeta.latitude, withMeta.longitude);
          if (name) patch.locationName = name;
        }
      }
      if (Object.keys(patch).length > 0) {
        await prisma.timelineEvent.update({ where: { id: event.id }, data: patch });
      }
    }

    await audit("event.media.upload", { userId: user!.id, entity: "TimelineEvent", entityId: id, detail: { count: created.length } });
    return NextResponse.json({ media: created }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
