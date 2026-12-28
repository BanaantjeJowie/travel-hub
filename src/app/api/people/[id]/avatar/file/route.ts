import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readFile } from "@/lib/storage";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const person = await prisma.person.findUnique({ where: { id }, select: { avatarKey: true, isPublic: true } });
  if (!person?.avatarKey) return new NextResponse("Niet gevonden", { status: 404 });
  if (!person.isPublic) {
    const session = await getSessionUser();
    if (!isHubAdmin(session)) return new NextResponse("Niet gevonden", { status: 404 });
  }
  try {
    const data = await readFile(person.avatarKey);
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
