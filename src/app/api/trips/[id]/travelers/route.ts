import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canPublishToTrip, canViewTrip } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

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

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!(await canViewTrip(user, id))) return jsonError("Niet gevonden", 404);

  const travelers = await prisma.tripTraveler.findMany({
    where: { tripId: id },
    orderBy: { createdAt: "asc" },
    include: { person: { select: { id: true, slug: true, displayName: true, avatarKey: true, user: { select: { id: true, avatarKey: true } } } } },
  });
  return NextResponse.json({ travelers });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canPublishToTrip(user, id))) return jsonError("Geen toegang", 403);

    const body = (await req.json()) as { personId?: string; displayName?: string };
    let personId = body.personId ?? null;

    // Quick-add: someone who is not in the system yet gets a Person record on the fly.
    if (!personId) {
      const displayName = body.displayName?.trim();
      if (!displayName) return jsonError("Kies een persoon of geef een naam op");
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

    const duplicate = await prisma.tripTraveler.findFirst({
      where: { tripId: id, personId },
      select: { id: true },
    });
    if (duplicate) return jsonError("Deze persoon staat al in de reizigerslijst");

    const traveler = await prisma.tripTraveler.create({
      data: { tripId: id, personId },
      include: { person: { select: { id: true, slug: true, displayName: true, avatarKey: true, user: { select: { id: true, avatarKey: true } } } } },
    });
    await audit("trip.traveler.add", { userId: user!.id, entity: "Trip", entityId: id, detail: { personId } });
    return NextResponse.json({ traveler }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canPublishToTrip(user, id))) return jsonError("Geen toegang", 403);

    const { searchParams } = new URL(req.url);
    const travelerId = searchParams.get("travelerId");
    if (!travelerId) return jsonError("travelerId ontbreekt");

    await prisma.tripTraveler.deleteMany({ where: { id: travelerId, tripId: id } });
    await audit("trip.traveler.remove", { userId: user!.id, entity: "Trip", entityId: id, detail: { travelerId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
