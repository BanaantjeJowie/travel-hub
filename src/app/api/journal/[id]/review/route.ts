import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const entry = await prisma.journalEntry.findUnique({ where: { id } });
    if (!entry) return jsonError("Niet gevonden", 404);
    if (!(await canManageTrip(user, entry.tripId))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as { decision?: string; note?: string };
    if (body.decision !== "approve" && body.decision !== "reject") return jsonError("Ongeldige beslissing");

    const updated = await prisma.journalEntry.update({
      where: { id },
      data:
        body.decision === "approve"
          ? { status: "PUBLISHED", publishedAt: new Date(), reviewNote: body.note ?? null }
          : { status: "REJECTED", reviewNote: body.note ?? null },
    });
    await audit(`journal.${body.decision}`, { userId: user!.id, entity: "JournalEntry", entityId: id, detail: { note: body.note } });
    return NextResponse.json({ entry: updated });
  } catch (err) {
    return handleError(err);
  }
}
