import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canManageTrip, canViewTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { mediaMetaSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { removeFile } from "@/lib/storage";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  const media = await prisma.media.findUnique({
    where: { id },
    include: { trip: { select: { id: true, slug: true, title: true, isPublic: true, isArchived: true } } },
  });
  if (!media) return jsonError("Niet gevonden", 404);
  if (!(await canViewTrip(user, media.tripId))) return jsonError("Niet gevonden", 404);
  return NextResponse.json({ media });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, media.tripId))) return jsonError("Geen toegang", 403);

    const parsed = mediaMetaSchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const d = parsed.data;

    if (media.status === "PUBLISHED") {
      const revision = await prisma.revision.create({
        data: {
          entityType: "media",
          entityId: id,
          authorId: user!.id,
          snapshot: d as never,
          status: "PENDING",
        },
      });
      await audit("media.revision.create", { userId: user!.id, entity: "Media", entityId: id, detail: { revisionId: revision.id } });
      return NextResponse.json({ revision, pending: true }, { status: 202 });
    }

    const updated = await prisma.media.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.credit !== undefined ? { credit: d.credit } : {}),
        ...(d.takenAt !== undefined ? { takenAt: d.takenAt ? new Date(d.takenAt) : null } : {}),
        ...(d.latitude !== undefined ? { latitude: d.latitude } : {}),
        ...(d.longitude !== undefined ? { longitude: d.longitude } : {}),
        ...(d.dayId !== undefined ? { dayId: d.dayId } : {}),
        ...(d.tripLocationId !== undefined ? { tripLocationId: d.tripLocationId } : {}),
        ...(d.personId !== undefined ? { personId: d.personId } : {}),
      },
    });
    await audit("media.update", { userId: user!.id, entity: "Media", entityId: id });
    return NextResponse.json({ media: updated });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) return jsonError("Niet gevonden", 404);
    if (!(await canManageTrip(user, media.tripId))) return jsonError("Geen toegang", 403);
    await prisma.media.delete({ where: { id } });
    for (const key of [media.storageKey, media.thumbKey, media.webKey]) {
      if (key) await removeFile(key);
    }
    await audit("media.delete", { userId: user!.id, entity: "Media", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
