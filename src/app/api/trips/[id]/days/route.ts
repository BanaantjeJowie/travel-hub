import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip } from "@/lib/rbac";
import { daySchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);

    const parsed = daySchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");

    const date = new Date(parsed.data.date);
    if (Number.isNaN(date.getTime())) return jsonError("Ongeldige datum");

    const day = await prisma.tripDay.upsert({
      where: { tripId_date: { tripId: id, date } },
      update: { title: parsed.data.title ?? null, notes: parsed.data.notes ?? null },
      create: { tripId: id, date, title: parsed.data.title ?? null, notes: parsed.data.notes ?? null },
    });
    return NextResponse.json({ day }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
