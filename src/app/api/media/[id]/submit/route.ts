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
    const media = await prisma.media.findUnique({ where: { id }, include: { trip: true } });
    if (!media) return jsonError("Niet gevonden", 404);
    if (!(await canPublishToTrip(user, media.tripId))) return jsonError("Geen toegang", 403);

    if (!media.trip.requireApproval) {
      const published = await prisma.media.update({
        where: { id },
        data: { status: "PUBLISHED", publishedAt: new Date(), reviewNote: null },
      });
      return NextResponse.json({ media: published });
    }

    const updated = await prisma.media.update({
      where: { id },
      data: { status: "PENDING", reviewNote: null },
    });
    await audit("media.submit", { userId: user!.id, entity: "Media", entityId: id });
    await notifyDiscord({
      title: "Media wacht op goedkeuring",
      description: updated.originalName,
      url: "/admin/review",
      color: 0xe9c46a,
      fields: [
        { name: "Reis", value: media.trip.title, inline: true },
        { name: "Door", value: user!.name, inline: true },
      ],
    });
    return NextResponse.json({ media: updated });
  } catch (err) {
    return handleError(err);
  }
}
