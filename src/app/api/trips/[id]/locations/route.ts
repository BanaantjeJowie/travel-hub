import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as { locationId?: string; label?: string; dayId?: string };
    if (!body.locationId) return jsonError("locationId ontbreekt");

    const tripLocation = await prisma.tripLocation.upsert({
      where: { tripId_locationId: { tripId: id, locationId: body.locationId } },
      update: { label: body.label ?? null, dayId: body.dayId ?? null },
      create: { tripId: id, locationId: body.locationId, label: body.label ?? null, dayId: body.dayId ?? null },
      include: { location: true },
    });
    return NextResponse.json({ tripLocation }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
