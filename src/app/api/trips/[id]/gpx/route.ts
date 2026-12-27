import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, canViewTrip } from "@/lib/rbac";

function xmlEscape(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!(await canViewTrip(user, id))) return new NextResponse("Niet gevonden", { status: 404 });

  const trip = await prisma.trip.findUnique({
    where: { id },
    select: {
      title: true,
      summary: true,
      events: {
        where: { status: "PUBLISHED", latitude: { not: null }, longitude: { not: null } },
        orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
        select: { title: true, latitude: true, longitude: true, occurredAt: true },
      },
    },
  });
  if (!trip) return new NextResponse("Niet gevonden", { status: 404 });

  const points = trip.events
    .map((e) => {
      const time = e.occurredAt ? `\n        <time>${e.occurredAt.toISOString()}</time>` : "";
      return `      <wpt lat="${e.latitude}" lon="${e.longitude}"><name>${xmlEscape(e.title)}</name>${time}</wpt>`;
    })
    .join("\n");

  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Travel Hub" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${xmlEscape(trip.title)}</name>${trip.summary ? `<desc>${xmlEscape(trip.summary)}</desc>` : ""}</metadata>
${points}
</gpx>
`;

  const filename = `${trip.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "trip"}.gpx`;
  return new NextResponse(gpx, {
    headers: {
      "Content-Type": "application/gpx+xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
