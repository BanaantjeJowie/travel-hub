import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin, canManageTrip, getTripRole } from "@/lib/rbac";
import { inviteSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Niet ingelogd", 401);
  if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);

  const invites = await prisma.invitation.findMany({
    orderBy: { createdAt: "desc" },
    include: { trip: { select: { title: true, slug: true } }, sentBy: { select: { name: true } } },
  });
  return NextResponse.json({ invites });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);

    const raw = await req.json();
    const parsed = inviteSchema.safeParse(raw);
    const tripId = typeof raw?.tripId === "string" && raw.tripId ? raw.tripId : null;

    if (tripId) {
      if (!(await canManageTrip(user, tripId))) return jsonError("Geen toegang", 403);
    } else if (!isHubAdmin(user)) {
      return jsonError("Alleen hubbeheerders kunnen globale uitnodigingen versturen", 403);
    }

    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const { email, role } = parsed.data;
    if (role === "TRIP_OWNER" && !(isHubAdmin(user) || (tripId && (await getTripRole(user.id, tripId)) === "TRIP_OWNER"))) {
      return jsonError("Alleen de Hub Owner of een reiseigenaar kan een reiseigenaar uitnodigen", 403);
    }

    const token = crypto.randomBytes(24).toString("hex");
    const invite = await prisma.invitation.create({
      data: {
        email: email.toLowerCase(),
        token,
        tripId: tripId ?? null,
        role,
        sentById: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
      },
    });
    await audit("invite.create", { userId: user.id, entity: "Invitation", entityId: invite.id, detail: { email, tripId } });
    return NextResponse.json({ invite }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
