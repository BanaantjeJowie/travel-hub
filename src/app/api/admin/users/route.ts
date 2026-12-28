import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser, isHubAdmin, isHubOwner } from "@/lib/rbac";
import { handleError, jsonError } from "@/lib/http";
import { audit } from "@/lib/audit";

const updateSchema = z.object({
  userId: z.string().min(1),
  name: z.string().min(2).max(120).optional(),
  email: z.string().email().optional(),
  globalRole: z.enum(["HUB_OWNER", "HUB_ADMIN", "USER"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().max(200).optional(),
  personId: z.string().nullable().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError("Niet ingelogd", 401);
  if (!isHubAdmin(user)) return jsonError("Geen toegang", 403);

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      globalRole: true,
      isActive: true,
      createdAt: true,
      person: { select: { id: true, slug: true, displayName: true } },
      _count: { select: { memberships: true } },
    },
  });
  return NextResponse.json({ users });
}

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return jsonError("Niet ingelogd", 401);
    if (!isHubOwner(user)) return jsonError("Alleen de Hub Owner kan gebruikers wijzigen", 403);

    const parsed = updateSchema.safeParse(await req.json());
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Ongeldige invoer");
    const body = parsed.data;

    const target = await prisma.user.findUnique({
      where: { id: body.userId },
      select: { id: true, email: true, globalRole: true, person: { select: { id: true } } },
    });
    if (!target) return jsonError("Gebruiker niet gevonden", 404);

    if (target.id === user.id) {
      if (body.globalRole && body.globalRole !== "HUB_OWNER") {
        return jsonError("Je kunt je eigen Hub Owner-rol niet verwijderen");
      }
      if (body.isActive === false) return jsonError("Je kunt je eigen account niet deactiveren");
    }

    const data: {
      name?: string;
      email?: string;
      globalRole?: "HUB_OWNER" | "HUB_ADMIN" | "USER";
      isActive?: boolean;
      passwordHash?: string;
      sessionVersion?: { increment: number };
    } = {};

    if (body.name !== undefined) data.name = body.name.trim();
    if (body.email !== undefined) {
      const email = body.email.trim().toLowerCase();
      const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      if (existing && existing.id !== target.id) return jsonError("Dit e-mailadres is al in gebruik");
      data.email = email;
    }
    if (body.globalRole !== undefined) data.globalRole = body.globalRole;
    if (body.isActive !== undefined) data.isActive = body.isActive;
    if (body.password) {
      if (body.password.length < 10) return jsonError("Wachtwoord moet minimaal 10 tekens zijn");
      data.passwordHash = await bcrypt.hash(body.password, 12);
      data.sessionVersion = { increment: 1 };
    }

    if (body.personId !== undefined) {
      if (body.personId === null) {
        if (target.person) {
          await prisma.person.update({ where: { id: target.person.id }, data: { userId: null } });
        }
      } else {
        const person = await prisma.person.findUnique({
          where: { id: body.personId },
          select: { id: true, userId: true },
        });
        if (!person) return jsonError("Persoon niet gevonden", 404);
        if (person.userId && person.userId !== target.id) {
          return jsonError("Deze persoon is al gekoppeld aan een andere gebruiker");
        }
        if (target.person && target.person.id !== person.id) {
          await prisma.person.update({ where: { id: target.person.id }, data: { userId: null } });
        }
        await prisma.person.update({ where: { id: person.id }, data: { userId: target.id } });
      }
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        globalRole: true,
        isActive: true,
        person: { select: { id: true, slug: true, displayName: true } },
      },
    });
    await audit("user.update", {
      userId: user.id,
      entity: "User",
      entityId: target.id,
      detail: { ...body, password: body.password ? "[changed]" : undefined },
    });
    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleError(err);
  }
}
