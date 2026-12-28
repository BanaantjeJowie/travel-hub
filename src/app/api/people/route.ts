import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { personSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function GET() {
  const user = await getSessionUser();
  const admin = isHubAdmin(user);
  const people = await prisma.person.findMany({
    where: admin ? {} : { isPublic: true },
    orderBy: { displayName: "asc" },
    select: {
      id: true,
      slug: true,
      displayName: true,
      bio: true,
      isPublic: true,
      userId: admin,
      avatarKey: admin,
      _count: { select: { tripMembers: true } },
    },
  });
  return NextResponse.json({ people });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubAdmin(user)) return jsonError("Alleen hubbeheerders kunnen personen aanmaken", 403);

    const body = await req.json();
    const parsed = personSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");

    const existing = await prisma.person.findUnique({ where: { slug: parsed.data.slug } });
    if (existing) return jsonError("Deze slug is al in gebruik");

    const person = await prisma.person.create({ data: parsed.data });
    await audit("person.create", { userId: user.id, entity: "Person", entityId: person.id });
    return NextResponse.json({ person }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
