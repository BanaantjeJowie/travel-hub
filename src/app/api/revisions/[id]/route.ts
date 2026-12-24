import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { applyRevision } from "@/lib/revisions";
import { audit } from "@/lib/audit";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);

    const revision = await prisma.revision.findUnique({ where: { id } });
    if (!revision) return jsonError("Niet gevonden", 404);

    const entity =
      revision.entityType === "media"
        ? await prisma.media.findUnique({ where: { id: revision.entityId }, select: { tripId: true } })
        : await prisma.journalEntry.findUnique({ where: { id: revision.entityId }, select: { tripId: true } });
    if (!entity) return jsonError("Niet gevonden", 404);
    if (!(await canManageTrip(user, entity.tripId))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as { decision?: string; note?: string };
    if (body.decision !== "approve" && body.decision !== "reject") return jsonError("Ongeldige beslissing");

    const updated = await applyRevision(id, body.decision, body.note);
    await audit(`revision.${body.decision}`, { userId: user.id, entity: "Revision", entityId: id });
    return NextResponse.json({ revision: updated });
  } catch (err) {
    return handleError(err);
  }
}
