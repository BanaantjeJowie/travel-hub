import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canManageTrip, canViewTrip } from "@/lib/rbac";
import { journalSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  const entry = await prisma.journalEntry.findUnique({ where: { id } });
  if (!entry) return jsonError("Niet gevonden", 404);
  if (!(await canViewTrip(user, entry.tripId))) return jsonError("Niet gevonden", 404);
  if (entry.status !== "PUBLISHED" && !(await canPublishToTrip(user, entry.tripId))) return jsonError("Niet gevonden", 404);
  return NextResponse.json({ entry });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const entry = await prisma.journalEntry.findUnique({ where: { id } });
    if (!entry) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, entry.tripId))) return jsonError("Geen toegang", 403);

    const parsed = journalSchema.partial().safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const d = parsed.data;

    if (entry.status === "PUBLISHED") {
      const revision = await prisma.revision.create({
        data: {
          entityType: "journal",
          entityId: id,
          authorId: user!.id,
          snapshot: d as never,
          status: "PENDING",
        },
      });
      await audit("journal.revision.create", { userId: user!.id, entity: "JournalEntry", entityId: id, detail: { revisionId: revision.id } });
      return NextResponse.json({ revision, pending: true }, { status: 202 });
    }

    const updated = await prisma.journalEntry.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.slug !== undefined ? { slug: d.slug } : {}),
        ...(d.body !== undefined ? { body: d.body } : {}),
        ...(d.dayId !== undefined ? { dayId: d.dayId } : {}),
        ...(d.tripLocationId !== undefined ? { tripLocationId: d.tripLocationId } : {}),
      },
    });
    await audit("journal.update", { userId: user!.id, entity: "JournalEntry", entityId: id });
    return NextResponse.json({ entry: updated });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const entry = await prisma.journalEntry.findUnique({ where: { id } });
    if (!entry) return jsonError("Niet gevonden", 404);
    if (!(await canManageTrip(user, entry.tripId))) return jsonError("Geen toegang", 403);
    await prisma.journalEntry.delete({ where: { id } });
    await audit("journal.delete", { userId: user!.id, entity: "JournalEntry", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
