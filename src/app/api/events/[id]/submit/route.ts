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
    const event = await prisma.timelineEvent.findUnique({ where: { id }, include: { trip: true } });
    if (!event) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, event.tripId))) return jsonError("Geen toegang", 403);

    if (!event.trip.requireApproval) {
      const published = await prisma.timelineEvent.update({
        where: { id },
        data: { status: "PUBLISHED", publishedAt: new Date(), reviewNote: null },
      });
      return NextResponse.json({ event: published });
    }

    const updated = await prisma.timelineEvent.update({
      where: { id },
      data: { status: "PENDING", reviewNote: null },
    });
    await audit("event.submit", { userId: user!.id, entity: "TimelineEvent", entityId: id });
    await notifyDiscord({
      title: "Moment wacht op goedkeuring",
      description: updated.title,
      url: "/admin/review",
      color: 0xe9c46a,
      fields: [
        { name: "Reis", value: event.trip.title, inline: true },
        { name: "Door", value: user!.name, inline: true },
      ],
    });
    return NextResponse.json({ event: updated });
  } catch (err) {
    return handleError(err);
  }
}
