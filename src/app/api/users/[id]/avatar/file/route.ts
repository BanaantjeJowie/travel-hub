import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readFile } from "@/lib/storage";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      avatarKey: true,
      person: { select: { isPublic: true } },
      authoredTrips: { where: { isPublic: true, isArchived: false }, select: { id: true }, take: 1 },
    },
  });
  if (!user?.avatarKey) return new NextResponse("Niet gevonden", { status: 404 });

  const isPublic = !!user.person?.isPublic || user.authoredTrips.length > 0;
  if (!isPublic) {
    const session = await getSessionUser();
    if (!session || (session.id !== id && !isHubAdmin(session))) {
      return new NextResponse("Niet gevonden", { status: 404 });
    }
  }
  try {
    const data = await readFile(user.avatarKey);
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
