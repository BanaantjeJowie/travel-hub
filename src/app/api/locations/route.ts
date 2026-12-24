import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { locationSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";

export async function GET() {
  const locations = await prisma.location.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ locations });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);

    const parsed = locationSchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");

    const existing = await prisma.location.findUnique({ where: { slug: parsed.data.slug } });
    if (existing) return jsonError("Deze slug is al in gebruik");

    const location = await prisma.location.create({ data: parsed.data });
    return NextResponse.json({ location }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
