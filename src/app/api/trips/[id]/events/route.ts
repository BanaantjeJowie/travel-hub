import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canViewTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { forwardGeocode, reverseGeocode } from "@/lib/geocode";
import { isCategoryId } from "@/lib/categories";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!(await canViewTrip(user, id))) return jsonError("Niet gevonden", 404);
  const canEdit = await canPublishToTrip(user, id);

  const events = await prisma.timelineEvent.findMany({
    where: { tripId: id, ...(canEdit ? {} : { status: "PUBLISHED" }) },
    orderBy: [{ occurredAt: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      media: { where: canEdit ? {} : { status: "PUBLISHED" }, orderBy: { createdAt: "asc" } },
      author: { select: { name: true } },
      tripLocation: { include: { location: true } },
    },
  });
  return NextResponse.json({ events });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canPublishToTrip(user, id))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as {
      title?: string;
      body?: string;
      category?: string | null;
      locationName?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      occurredAt?: string | null;
      tripLocationId?: string | null;
      dayId?: string | null;
    };
    if (!body.title || body.title.trim().length < 1) return jsonError("Titel is verplicht");

    const trip = await prisma.trip.findUnique({ where: { id }, select: { requireApproval: true } });
    if (!trip) return jsonError("Reis niet gevonden", 404);

    let latitude = typeof body.latitude === "number" ? body.latitude : null;
    let longitude = typeof body.longitude === "number" ? body.longitude : null;
    let locationName = body.locationName?.trim() || null;
    if (locationName && (latitude === null || longitude === null)) {
      const geo = await forwardGeocode(locationName);
      if (geo) {
        latitude = geo.latitude;
        longitude = geo.longitude;
      }
    } else if (!locationName && latitude !== null && longitude !== null) {
      locationName = await reverseGeocode(latitude, longitude);
    }

    const event = await prisma.timelineEvent.create({
      data: {
        tripId: id,
        authorId: user!.id,
        title: body.title.trim(),
        body: body.body?.trim() || null,
        category: isCategoryId(body.category) ? body.category : null,
        locationName,
        latitude,
        longitude,
        occurredAt: body.occurredAt ? new Date(body.occurredAt) : null,
        tripLocationId: body.tripLocationId || null,
        dayId: body.dayId || null,
        status: trip.requireApproval ? "DRAFT" : "PUBLISHED",
        publishedAt: trip.requireApproval ? null : new Date(),
      },
      include: { media: true },
    });
    await audit("event.create", { userId: user!.id, entity: "TimelineEvent", entityId: event.id });
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
