import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canViewTrip } from "@/lib/rbac";
import { journalSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!(await canViewTrip(user, id))) return jsonError("Niet gevonden", 404);
  const canEdit = await canPublishToTrip(user, id);

  const entries = await prisma.journalEntry.findMany({
    where: { tripId: id, ...(canEdit ? {} : { status: "PUBLISHED" }) },
    orderBy: [{ createdAt: "desc" }],
    include: { author: { select: { name: true } }, day: true },
  });
  return NextResponse.json({ entries });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canPublishToTrip(user, id))) return jsonError("Geen toegang", 403);

    const parsed = journalSchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");

    const entry = await prisma.journalEntry.create({
      data: {
        tripId: id,
        authorId: user!.id,
        title: parsed.data.title,
        slug: parsed.data.slug,
        body: parsed.data.body,
        dayId: parsed.data.dayId ?? null,
        tripLocationId: parsed.data.tripLocationId ?? null,
        status: "DRAFT",
      },
    });
    await audit("journal.create", { userId: user!.id, entity: "JournalEntry", entityId: entry.id });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
