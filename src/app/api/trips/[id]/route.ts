import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canManageTrip, canViewTrip, isHubOwner } from "@/lib/rbac";
import { tripPatchSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";
import { removeFile } from "@/lib/storage";
import { notifyDiscord } from "@/lib/notifications";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!(await canViewTrip(user, id))) return jsonError("Niet gevonden", 404);

  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true } }, person: true } },
      days: { orderBy: { date: "asc" }, include: { activities: { orderBy: { sortOrder: "asc" } } } },
      locations: { include: { location: true } },
    },
  });
  if (!trip) return jsonError("Niet gevonden", 404);
  return NextResponse.json({ trip });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);

    const body = await req.json();
    const parsed = tripPatchSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const data = parsed.data;

    const trip = await prisma.trip.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.summary !== undefined ? { summary: data.summary } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.intro !== undefined ? { intro: data.intro } : {}),
        ...(data.info !== undefined ? { info: data.info } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate ? new Date(data.startDate) : null } : {}),
        ...(data.endDate !== undefined ? { endDate: data.endDate ? new Date(data.endDate) : null } : {}),
        ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
        ...(data.countries !== undefined ? { countries: data.countries } : {}),
        ...(data.cities !== undefined ? { cities: data.cities } : {}),
        ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
        ...(data.requireApproval !== undefined ? { requireApproval: data.requireApproval } : {}),
        ...(data.authorId !== undefined ? { authorId: data.authorId || null } : {}),
      },
    });
    await audit("trip.update", { userId: user!.id, entity: "Trip", entityId: id });
    return NextResponse.json({ trip });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    const url = new URL(req.url);
    const permanent = url.searchParams.get("permanent") === "1" || url.searchParams.get("permanent") === "true";

    if (permanent) {
      if (!isHubOwner(user)) return jsonError("Geen toegang", 403);
      const trip = await prisma.trip.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          slug: true,
          coverKey: true,
          media: { select: { storageKey: true, thumbKey: true, webKey: true } },
        },
      });
      if (!trip) return jsonError("Niet gevonden", 404);

      const keys = new Set<string>();
      for (const m of trip.media) {
        if (m.storageKey) keys.add(m.storageKey);
        if (m.thumbKey) keys.add(m.thumbKey);
        if (m.webKey) keys.add(m.webKey);
      }
      if (trip.coverKey) keys.add(trip.coverKey);

      await prisma.trip.delete({ where: { id } });
      await Promise.all([...keys].map((key) => removeFile(key)));
      await audit("trip.delete", {
        userId: user!.id,
        entity: "Trip",
        entityId: id,
        detail: { title: trip.title, slug: trip.slug, mediaCount: trip.media.length, filesRemoved: keys.size },
      });
      await notifyDiscord({
        title: "Reis definitief verwijderd",
        description: trip.title,
        url: "/admin/trips",
        color: 0xe76f51,
        fields: [
          { name: "Slug", value: trip.slug, inline: true },
          { name: "Media verwijderd", value: String(trip.media.length), inline: true },
        ],
      });
      return NextResponse.json({ ok: true });
    }

    if (!(await canManageTrip(user, id))) return jsonError("Geen toegang", 403);
    await prisma.trip.update({ where: { id }, data: { isArchived: true, isPublic: false } });
    await audit("trip.archive", { userId: user!.id, entity: "Trip", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
