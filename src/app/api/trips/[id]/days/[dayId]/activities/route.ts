import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip } from "@/lib/rbac";
import { activitySchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";

export async function POST(req: Request, ctx: { params: Promise<{ id: string; dayId: string }> }) {
  try {
    const { id, dayId } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);

    const parsed = activitySchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");

    const day = await prisma.tripDay.findFirst({ where: { id: dayId, tripId: id } });
    if (!day) return jsonError("Dag niet gevonden", 404);

    const activity = await prisma.activity.create({
      data: {
        dayId,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        startTime: parsed.data.startTime ?? null,
        endTime: parsed.data.endTime ?? null,
        category: parsed.data.category ?? null,
        locationId: parsed.data.locationId ?? null,
      },
    });
    return NextResponse.json({ activity }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
