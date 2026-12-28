import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip, isHubAdmin, getTripRole } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

const ROLES = ["TRIP_OWNER", "TRIP_ADMIN", "PUBLISHER", "PARTICIPANT"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

async function uniquePersonSlug(base: string): Promise<string> {
  const root = base || "persoon";
  let candidate = root;
  let n = 2;
  while (await prisma.person.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    candidate = `${root}-${n++}`;
  }
  return candidate;
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as {
      userId?: string;
      personId?: string;
      displayName?: string;
      role?: string;
    };
    const role = body.role ?? "PARTICIPANT";
    if (!ROLES.includes(role)) return jsonError("Ongeldige rol");
    if (role === "TRIP_OWNER" && !(isHubAdmin(user) || (await getTripRole(user!.id, id)) === "TRIP_OWNER")) {
      return jsonError("Alleen de Hub Owner of een reiseigenaar kan een reiseigenaar toevoegen", 403);
    }

    let personId = body.personId ?? null;

    // Someone without an account: create the Person record on the fly.
    if (!body.userId && !personId) {
      const displayName = body.displayName?.trim();
      if (!displayName) return jsonError("Kies een gebruiker of geef een naam op");
      if (displayName.length < 2) return jsonError("Naam is te kort");

      const existing = await prisma.person.findFirst({
        where: { displayName: { equals: displayName, mode: "insensitive" } },
        select: { id: true },
      });
      if (existing) {
        personId = existing.id;
      } else {
        const person = await prisma.person.create({
          data: { displayName, slug: await uniquePersonSlug(slugify(displayName)), isPublic: true },
          select: { id: true },
        });
        personId = person.id;
      }
    }

    if (!body.userId && !personId) return jsonError("Kies een gebruiker of persoon");

    const duplicate = await prisma.tripMember.findFirst({
      where: {
        tripId: id,
        ...(body.userId ? { userId: body.userId } : { personId }),
      },
      select: { id: true },
    });
    if (duplicate) return jsonError("Deze persoon is al lid van deze reis");

    if (body.userId) {
      const targetUser = await prisma.user.findUnique({ where: { id: body.userId }, select: { id: true } });
      if (!targetUser) return jsonError("Gebruiker niet gevonden", 404);
    }

    const member = await prisma.tripMember.create({
      data: { tripId: id, userId: body.userId ?? null, personId: body.userId ? null : personId, role: role as never },
      include: {
        user: { select: { id: true, name: true, email: true } },
        person: { select: { id: true, displayName: true } },
      },
    });
    await audit("trip.member.add", { userId: user!.id, entity: "Trip", entityId: id, detail: { role } });
    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as { memberId?: string; role?: string };
    if (!body.memberId) return jsonError("memberId ontbreekt");
    if (!body.role || !ROLES.includes(body.role)) return jsonError("Ongeldige rol");

    const existing = await prisma.tripMember.findFirst({
      where: { id: body.memberId, tripId: id },
      select: { id: true, role: true },
    });
    if (!existing) return jsonError("Lid niet gevonden", 404);

    const callerIsOwner = isHubAdmin(user) || (await getTripRole(user!.id, id)) === "TRIP_OWNER";
    if ((existing.role === "TRIP_OWNER" || body.role === "TRIP_OWNER") && !callerIsOwner) {
      return jsonError("Alleen de Hub Owner of een reiseigenaar kan de rol van reiseigenaar wijzigen", 403);
    }
    if (existing.role === "TRIP_OWNER" && body.role !== "TRIP_OWNER") {
      const owners = await prisma.tripMember.count({ where: { tripId: id, role: "TRIP_OWNER" } });
      if (owners <= 1) return jsonError("Een reis moet minstens één reiseigenaar houden");
    }

    const member = await prisma.tripMember.updateMany({
      where: { id: body.memberId, tripId: id },
      data: { role: body.role as never },
    });
    if (member.count === 0) return jsonError("Lid niet gevonden", 404);
    await audit("trip.member.role", { userId: user!.id, entity: "Trip", entityId: id, detail: body });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);
    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");
    if (!memberId) return jsonError("memberId ontbreekt");
    const target = await prisma.tripMember.findFirst({
      where: { id: memberId, tripId: id },
      select: { id: true, role: true },
    });
    if (!target) return jsonError("Lid niet gevonden", 404);
    const callerIsOwner = isHubAdmin(user) || (await getTripRole(user!.id, id)) === "TRIP_OWNER";
    if (target.role === "TRIP_OWNER") {
      if (!callerIsOwner) return jsonError("Alleen de Hub Owner of een reiseigenaar kan een reiseigenaar verwijderen", 403);
      const owners = await prisma.tripMember.count({ where: { tripId: id, role: "TRIP_OWNER" } });
      if (owners <= 1) return jsonError("Een reis moet minstens één reiseigenaar houden");
    }
    await prisma.tripMember.deleteMany({ where: { id: memberId, tripId: id } });
    await audit("trip.member.remove", { userId: user!.id, entity: "Trip", entityId: id, detail: { memberId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
