import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { notifyDiscord } from "@/lib/notifications";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const entry = await prisma.journalEntry.findUnique({ where: { id }, include: { trip: true } });
    if (!entry) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, entry.tripId))) return jsonError("Geen toegang", 403);

    if (!entry.trip.requireApproval) {
      const published = await prisma.journalEntry.update({
        where: { id },
        data: { status: "PUBLISHED", publishedAt: new Date(), reviewNote: null },
      });
      return NextResponse.json({ entry: published });
    }

    const updated = await prisma.journalEntry.update({
      where: { id },
      data: { status: "PENDING", reviewNote: null },
    });
    await audit("journal.submit", { userId: user!.id, entity: "JournalEntry", entityId: id });
    await notifyDiscord({
      title: "Verslag wacht op goedkeuring",
      description: updated.title,
      url: "/admin/review",
      color: 0xe9c46a,
      fields: [
        { name: "Reis", value: entry.trip.title, inline: true },
        { name: "Door", value: user!.name, inline: true },
      ],
    });
    return NextResponse.json({ entry: updated });
  } catch (err) {
    return handleError(err);
  }
}
