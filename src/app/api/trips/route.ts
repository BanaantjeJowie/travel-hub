import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { tripSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { notifyDiscord } from "@/lib/notifications";

export async function GET() {
  const user = await getSessionUser();
  const where = isHubAdmin(user)
    ? {}
    : user
      ? { OR: [{ isPublic: true, isArchived: false }, { members: { some: { userId: user.id } } }] }
      : { isPublic: true, isArchived: false };

  const trips = await prisma.trip.findMany({
    where,
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      coverKey: true,
      startDate: true,
      endDate: true,
      countries: true,
      cities: true,
      isPublic: true,
      isArchived: true,
      _count: { select: { media: true, entries: true, members: true } },
    },
  });
  return NextResponse.json({ trips });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubAdmin(user)) return jsonError("Alleen hubbeheerders kunnen reizen aanmaken", 403);

    const body = await req.json();
    const parsed = tripSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");

    const data = parsed.data;
    const existing = await prisma.trip.findUnique({ where: { slug: data.slug } });
    if (existing) return jsonError("Deze slug is al in gebruik");

    const trip = await prisma.trip.create({
      data: {
        title: data.title,
        slug: data.slug,
        summary: data.summary ?? null,
        description: data.description ?? null,
        intro: data.intro ?? null,
        info: data.info ?? null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        timezone: data.timezone,
        countries: data.countries,
        cities: data.cities,
        isPublic: data.isPublic,
        requireApproval: data.requireApproval,
        authorId: data.authorId ?? user.id,
        members: { create: { userId: user.id, role: "TRIP_OWNER" } },
      },
    });

    await audit("trip.create", { userId: user.id, entity: "Trip", entityId: trip.id, detail: { slug: trip.slug } });
    await notifyDiscord({
      title: "Nieuwe reis aangemaakt",
      description: trip.title,
      url: `/admin/trips/${trip.id}`,
      fields: [
        { name: "Auteur", value: user.name, inline: true },
        { name: "Zichtbaarheid", value: trip.isPublic ? "Publiek" : "Privé", inline: true },
      ],
    });
    return NextResponse.json({ trip }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
