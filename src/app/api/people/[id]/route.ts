import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin } from "@/lib/rbac";
import { personPatchSchema } from "@/lib/validation";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  const admin = isHubAdmin(user);
  const person = await prisma.person.findUnique({
    where: { id },
    include: {
      tripMembers: admin
        ? { include: { trip: { select: { id: true, slug: true, title: true, isPublic: true, isArchived: true } } } }
        : {
            where: { trip: { isPublic: true, isArchived: false } },
            include: { trip: { select: { id: true, slug: true, title: true, isPublic: true } } },
          },
    },
  });
  if (!person) return jsonError("Niet gevonden", 404);
  if (!person.isPublic && !admin) return jsonError("Niet gevonden", 404);
  return NextResponse.json({ person });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);

    const parsed = personPatchSchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const person = await prisma.person.update({ where: { id }, data: parsed.data });
    await audit("person.update", { userId: user!.id, entity: "Person", entityId: id });
    return NextResponse.json({ person });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const user = await getSessionUser();
    if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);
    await prisma.person.delete({ where: { id } });
    await audit("person.delete", { userId: user!.id, entity: "Person", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
