import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readFile } from "@/lib/storage";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const trip = await prisma.trip.findUnique({ where: { id }, select: { coverKey: true } });
  if (!trip?.coverKey) return new NextResponse("Niet gevonden", { status: 404 });

  try {
    const data = await readFile(trip.coverKey);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Niet gevonden", { status: 404 });
  }
}
