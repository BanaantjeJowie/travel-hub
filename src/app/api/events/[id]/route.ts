import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canManageTrip, canViewTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { forwardGeocode, reverseGeocode } from "@/lib/geocode";
import { isCategoryId } from "@/lib/categories";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  const event = await prisma.timelineEvent.findUnique({
    where: { id },
    include: { media: true, tripLocation: { include: { location: true } } },
  });
  if (!event) return jsonError("Niet gevonden", 404);
  if (!(await canViewTrip(user, event.tripId))) return jsonError("Niet gevonden", 404);
  const canEdit = await canPublishToTrip(user, event.tripId);
  if (event.status !== "PUBLISHED" && !canEdit) return jsonError("Niet gevonden", 404);
  const visibleEvent = canEdit ? event : { ...event, media: event.media.filter((m) => m.status === "PUBLISHED") };
  return NextResponse.json({ event: visibleEvent });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const event = await prisma.timelineEvent.findUnique({ where: { id } });
    if (!event) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, event.tripId))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as {
      title?: string;
      body?: string | null;
      category?: string | null;
      locationName?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      occurredAt?: string | null;
      tripLocationId?: string | null;
      dayId?: string | null;
      sortOrder?: number;
    };

    let latitude = body.latitude;
    let longitude = body.longitude;
    let locationName = body.locationName !== undefined ? body.locationName?.trim() || null : undefined;

    if (locationName !== undefined) {
      if (!locationName) {
        latitude = null;
        longitude = null;
      } else if (latitude === undefined || longitude === undefined || latitude === null || longitude === null) {
        const geo = await forwardGeocode(locationName);
        if (geo) {
          latitude = geo.latitude;
          longitude = geo.longitude;
        }
      }
    } else if (latitude !== undefined && longitude !== undefined && latitude !== null && longitude !== null) {
      locationName = await reverseGeocode(latitude, longitude);
    }

    const updated = await prisma.timelineEvent.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title.trim() } : {}),
        ...(body.body !== undefined ? { body: body.body?.trim() || null } : {}),
        ...(body.category !== undefined ? { category: isCategoryId(body.category) ? body.category : null } : {}),
        ...(locationName !== undefined ? { locationName } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
        ...(body.occurredAt !== undefined ? { occurredAt: body.occurredAt ? new Date(body.occurredAt) : null } : {}),
        ...(body.tripLocationId !== undefined ? { tripLocationId: body.tripLocationId || null } : {}),
        ...(body.dayId !== undefined ? { dayId: body.dayId || null } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      },
      include: { media: true },
    });
    await audit("event.update", { userId: user!.id, entity: "TimelineEvent", entityId: id });
    return NextResponse.json({ event: updated });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const event = await prisma.timelineEvent.findUnique({ where: { id } });
    if (!event) return jsonError("Niet gevonden", 404);
    if (!(await canManageTrip(user, event.tripId))) return jsonError("Geen toegang", 403);
    await prisma.timelineEvent.delete({ where: { id } });
    await audit("event.delete", { userId: user!.id, entity: "TimelineEvent", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
