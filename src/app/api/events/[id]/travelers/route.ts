import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const event = await prisma.timelineEvent.findUnique({ where: { id }, select: { tripId: true } });
    if (!event) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, event.tripId))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as { personId?: string };
    if (!body.personId) return jsonError("personId ontbreekt");

    // Only people already on the trip's traveler list can be attached to a moment.
    const onTrip = await prisma.tripTraveler.findFirst({
      where: { tripId: event.tripId, personId: body.personId },
      select: { id: true },
    });
    if (!onTrip) return jsonError("Deze persoon staat niet in de reizigerslijst van deze reis");

    const existing = await prisma.eventTraveler.findFirst({
      where: { eventId: id, personId: body.personId },
      select: { id: true },
    });
    if (existing) return jsonError("Deze persoon is al aan dit moment gekoppeld");

    const traveler = await prisma.eventTraveler.create({
      data: { eventId: id, personId: body.personId },
      include: { person: { select: { id: true, slug: true, displayName: true, avatarKey: true, user: { select: { id: true, avatarKey: true } } } } },
    });
    await audit("event.traveler.add", { userId: user!.id, entity: "TimelineEvent", entityId: id, detail: body });
    return NextResponse.json({ traveler }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const event = await prisma.timelineEvent.findUnique({ where: { id }, select: { tripId: true } });
    if (!event) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, event.tripId))) return jsonError("Geen toegang", 403);

    const { searchParams } = new URL(req.url);
    const personId = searchParams.get("personId");
    if (!personId) return jsonError("personId ontbreekt");

    await prisma.eventTraveler.deleteMany({ where: { eventId: id, personId } });
    await audit("event.traveler.remove", { userId: user!.id, entity: "TimelineEvent", entityId: id, detail: { personId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
