import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readFile } from "@/lib/storage";
import { getSessionUser, canViewTrip } from "@/lib/rbac";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!(await canViewTrip(user, id))) return new NextResponse("Niet gevonden", { status: 404 });
  const trip = await prisma.trip.findUnique({
    where: { id },
    select: { coverKey: true, isPublic: true, isArchived: true },
  });
  if (!trip?.coverKey) return new NextResponse("Niet gevonden", { status: 404 });
  const cacheControl = trip.isPublic && !trip.isArchived ? "public, max-age=31536000, immutable" : "private, no-store";

  try {
    const data = await readFile(trip.coverKey);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": cacheControl,
      },
    });
  } catch {
    return new NextResponse("Niet gevonden", { status: 404 });
  }
}
